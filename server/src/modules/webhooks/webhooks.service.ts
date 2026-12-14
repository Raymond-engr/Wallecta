import type { IncomingHttpHeaders } from 'node:http';
import { AppError } from '../../common/errors';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { Prisma, type WebhookProvider } from '../../generated/prisma/client';
import { JOBS, QUEUES, enqueue } from '../../queues';
import { getWebhookVerifier } from './webhooks.verifiers';

export const webhookJobId = (eventId: string, attempts = 0) =>
  `webhook-${eventId}-a${attempts}`;

/**
 * ARCHITECTURE section 9. Verifies over the raw bytes, stores the event once, queues it, and returns.
 * A bad signature stores nothing. A repeated event is acknowledged and not processed again.
 */
export async function ingestWebhook(
  provider: WebhookProvider,
  rawBody: Buffer,
  headers: IncomingHttpHeaders
): Promise<{ duplicate: boolean }> {
  const verifier = getWebhookVerifier(provider);
  if (!verifier.verify(rawBody, headers)) {
    logger.warn('Webhook signature rejected', { provider });
    throw new AppError('UNAUTHORIZED', 'Invalid signature');
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody.toString('utf8'));
  } catch {
    throw new AppError(
      'VALIDATION_ERROR',
      'The webhook body is not valid JSON'
    );
  }
  const described = verifier.describe(payload);
  if (!described)
    throw new AppError(
      'VALIDATION_ERROR',
      'The webhook payload is not recognised'
    );

  let id: string;
  try {
    ({ id } = await prisma.webhookEvent.create({
      data: {
        provider,
        eventId: described.eventId,
        eventType: described.eventType,
        payload: payload as Prisma.InputJsonValue,
      },
      select: { id: true },
    }));
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    )
      return { duplicate: true };
    throw error;
  }

  try {
    await enqueue(
      QUEUES.webhooks,
      JOBS.webhooks.process,
      { webhookEventId: id },
      { jobId: webhookJobId(id) }
    );
  } catch (error) {
    // The row is saved, which is what counts: the sweeper queues it again. Still answer 200,
    // or the vendor's retry would only be dropped as a duplicate.
    logger.error('Could not queue a webhook event, the sweeper will', {
      webhookEventId: id,
      message: error instanceof Error ? error.message : 'unknown',
    });
  }
  return { duplicate: false };
}
