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
  getQueue,
  scheduleRecurring,
} from '../../queues';
import { getWebhookHandlers } from './webhooks.dispatch';
import { webhookJobId } from './webhooks.service';

const ALERT_AFTER_ATTEMPTS = 3;
/** One job's tries. They are spent within seconds, far less than a vendor or database outage. */
const QUICK_ATTEMPTS = 5;
const STALE_MS = 5 * 60 * 1000;
/** After the quick tries, one more round each gap, for as long as Paystack itself would resend. */
const RETRY_GAP_MS = 60 * 60 * 1000;
const RETRY_FOR_MS = 72 * 60 * 60 * 1000;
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

/** BullMQ ignores an add whose id still exists, and a failed job is kept for days. */
async function dropFinishedJob(jobId: string): Promise<void> {
  const previous = await getQueue(QUEUES.webhooks).getJob(jobId);
  if (!previous) return;
  if ((await previous.isFailed()) || (await previous.isCompleted()))
    await previous.remove();
}

/**
 * The database is the truth and the queue only speeds things up. If Redis lost a job, the
 * enqueue failed after the insert, or a job used up its tries, this queues the row again.
 * Money may depend on it: Paystack was already answered 200 and will not resend.
 */
export async function sweepWebhookEvents(): Promise<void> {
  const now = Date.now();
  const stale = await prisma.webhookEvent.findMany({
    where: {
      status: { in: ['RECEIVED', 'FAILED'] },
      createdAt: { gt: new Date(now - RETRY_FOR_MS) },
      OR: [
        {
          attempts: { lt: QUICK_ATTEMPTS },
          updatedAt: { lt: new Date(now - STALE_MS) },
        },
        { updatedAt: { lt: new Date(now - RETRY_GAP_MS) } },
      ],
    },
    // Longest waiting first, so events that keep failing cannot crowd out the rest.
    orderBy: { updatedAt: 'asc' },
    take: 200,
    select: { id: true, attempts: true },
  });
  for (const { id, attempts } of stale) {
    const jobId = webhookJobId(id, attempts);
    await dropFinishedJob(jobId);
    await enqueue(
      QUEUES.webhooks,
      JOBS.webhooks.process,
      { webhookEventId: id },
      { jobId }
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
