import type { Job, Worker } from 'bullmq';
import { z } from 'zod';
import { alertOps } from '../../common/utils/telegram';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import {
  JOBS,
  QUEUES,
  createWorker,
  enqueue,
  scheduleRecurring,
} from '../../queues';
import { getWebhookHandlers } from './webhooks.dispatch';
import { webhookJobId } from './webhooks.service';

const ALERT_AFTER_ATTEMPTS = 3;
const MAX_ATTEMPTS = 5;
const STALE_MS = 5 * 60 * 1000;
const SWEEP_EVERY_MS = 2 * 60 * 1000;

const jobData = z.object({ webhookEventId: z.uuid() });

/**
 * Hands a stored event to the module handlers for its provider. Safe to run twice: a finished
 * event is skipped, and handlers are idempotent. A handler that throws fails the job, so
 * BullMQ retries it; after 3 failed attempts ops are alerted.
 */
export async function processWebhookEvent(job: Job): Promise<void> {
  const { webhookEventId } = jobData.parse(job.data);
  const event = await prisma.webhookEvent.findUnique({
    where: { id: webhookEventId },
  });
  if (!event) {
    logger.warn('Webhook event for a job no longer exists', { webhookEventId });
    return;
  }
  if (event.status === 'PROCESSED' || event.status === 'IGNORED') return;

  const { attempts } = await prisma.webhookEvent.update({
    where: { id: event.id },
    data: { attempts: { increment: 1 } },
    select: { attempts: true },
  });

  try {
    const handlers = getWebhookHandlers().filter(
      (h) => h.provider === event.provider
    );
    // A money event nobody handles must not be quietly dropped: fail it so ops hear about it.
    if (handlers.length === 0)
      throw new Error(`No handler is registered for ${event.provider}`);
    let handled = false;
    for (const handler of handlers) {
      if ((await handler.handle(event)) === 'handled') handled = true;
    }
    await prisma.webhookEvent.update({
      where: { id: event.id },
      data: {
        status: handled ? 'PROCESSED' : 'IGNORED',
        processedAt: new Date(),
        lastError: null,
      },
    });
  } catch (error) {
    const message = (
      error instanceof Error ? error.message : 'unknown error'
    ).slice(0, 500);
    await prisma.webhookEvent.update({
      where: { id: event.id },
      data: { status: 'FAILED', lastError: message },
    });
    if (attempts >= ALERT_AFTER_ATTEMPTS) {
      await alertOps(
        'Webhook event keeps failing',
        [
          `provider: ${event.provider}`,
          `type: ${event.eventType}`,
          `event: ${event.id}`,
          `attempts: ${attempts}`,
          `error: ${message}`,
        ],
        `webhook-${event.id}`
      );
    }
    throw error;
  }
}

/**
 * The database is the truth and the queue only speeds things up. If Redis lost a job, or the
 * enqueue failed after the insert, this finds the row and queues it again.
 */
export async function sweepWebhookEvents(): Promise<void> {
  const stale = await prisma.webhookEvent.findMany({
    where: {
      status: { in: ['RECEIVED', 'FAILED'] },
      attempts: { lt: MAX_ATTEMPTS },
      updatedAt: { lt: new Date(Date.now() - STALE_MS) },
    },
    orderBy: { createdAt: 'asc' },
    take: 200,
    select: { id: true, attempts: true },
  });
  for (const { id, attempts } of stale) {
    await enqueue(
      QUEUES.webhooks,
      JOBS.webhooks.process,
      { webhookEventId: id },
      { jobId: webhookJobId(id, attempts) }
    );
  }
  if (stale.length > 0)
    logger.warn('Queued stale webhook events again', { count: stale.length });
}

export function startWebhookWorkers(): Worker[] {
  const worker = createWorker(QUEUES.webhooks, {
    [JOBS.webhooks.process]: processWebhookEvent,
    [JOBS.webhooks.sweep]: sweepWebhookEvents,
  });
  scheduleRecurring(
    QUEUES.webhooks,
    'webhooks-sweep',
    { every: SWEEP_EVERY_MS },
    { name: JOBS.webhooks.sweep }
  ).catch((error: unknown) =>
    logger.error('Could not schedule the webhook sweeper', {
      message: error instanceof Error ? error.message : 'unknown',
    })
  );
  return [worker];
}
