import type { Worker } from 'bullmq';
import { logger } from '../config/logger';
import { prisma } from '../config/prisma';
import { JOBS, QUEUES } from './constants';
import { scheduleRecurring } from './queue';
import { createWorker } from './worker';

/** Removes finished idempotency keys. Platform tables only; modules clean their own. */
export async function cleanup(): Promise<void> {
  const removed = await prisma.idempotencyKey.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
  logger.info('Maintenance cleanup done', {
    idempotencyKeysRemoved: removed.count,
  });
}

export function startPlatformWorkers(): Worker[] {
  return [
    createWorker(QUEUES.maintenance, { [JOBS.maintenance.cleanup]: cleanup }),
  ];
}

export async function schedulePlatformJobs(): Promise<void> {
  await scheduleRecurring(
    QUEUES.maintenance,
    'maintenance-cleanup-daily',
    { pattern: '0 3 * * *', tz: 'Africa/Lagos' },
    { name: JOBS.maintenance.cleanup }
  );
}
