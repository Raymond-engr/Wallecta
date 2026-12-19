import type { Job, Worker } from 'bullmq';
import { z } from 'zod';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { JOBS, QUEUES, createWorker, scheduleRecurring } from '../../queues';
import { ledgerCheck, revenueCheck } from './wallet.checks';
import { requeryTransaction, sweepSettlements } from './wallet.sweeper';

/** The wallet's own queue, for the daily checks (a module adding a queue names it after itself). */
export const WALLET_QUEUE = 'wallet';
export const WALLET_JOBS = {
  ledgerCheck: 'ledger-check',
  revenueCheck: 'revenue-check',
} as const;

const SWEEP_EVERY_MS = 2 * 60 * 1000;
const requeryData = z.object({ transactionId: z.uuid() });

async function requeryJob(job: Job): Promise<void> {
  const { transactionId } = requeryData.parse(job.data);
  const t = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });
  if (t && (t.status === 'PROCESSING' || t.status === 'PENDING'))
    await requeryTransaction(t);
}

export function startWalletWorkers(): Worker[] {
  const settlement = createWorker(QUEUES.settlement, {
    [JOBS.settlement.sweep]: () => sweepSettlements(),
    [JOBS.settlement.requery]: requeryJob,
  });
  const checks = createWorker(WALLET_QUEUE, {
    [WALLET_JOBS.ledgerCheck]: () => ledgerCheck(),
    [WALLET_JOBS.revenueCheck]: () => revenueCheck(),
  });
  const schedule = (
    queue: string,
    id: string,
    repeat: Parameters<typeof scheduleRecurring>[2],
    name: string
  ) =>
    scheduleRecurring(queue, id, repeat, { name }).catch((error: unknown) =>
      logger.error('Could not schedule a wallet job', {
        job: id,
        message: error instanceof Error ? error.message : 'unknown',
      })
    );
  void schedule(
    QUEUES.settlement,
    'settlement-sweep',
    { every: SWEEP_EVERY_MS },
    JOBS.settlement.sweep
  );
  void schedule(
    WALLET_QUEUE,
    'wallet-ledger-check',
    { pattern: '30 3 * * *', tz: 'Africa/Lagos' },
    WALLET_JOBS.ledgerCheck
  );
  void schedule(
    WALLET_QUEUE,
    'wallet-revenue-check',
    { pattern: '45 3 * * *', tz: 'Africa/Lagos' },
    WALLET_JOBS.revenueCheck
  );
  return [settlement, checks];
}
