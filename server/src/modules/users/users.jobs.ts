import type { Job, Worker } from 'bullmq';
import { randomUUID } from 'node:crypto';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { Prisma } from '../../generated/prisma/client';
import { JOBS, QUEUES } from '../../queues';
import { createWorker } from '../../queues';
import { forgetDevices, revokeAllSessions } from '../auth';
import { creditNow, debitNow, getBalances } from '../wallet';

// What the review account holds after a reset (the same figure the seed gives it).
export const SANDBOX_OPENING_BALANCE = new Prisma.Decimal('250000.00');

type ResetPayload = { userId: string };

/**
 * `maintenance:reset-review-sandbox`. Safe to run twice: the wallet calls carry a key made from
 * the job id, and a second run finds nothing left to correct.
 *
 * It only ever touches an account flagged `isReviewSandbox`: a job naming a real user is ignored.
 */
export async function resetReviewSandbox(
  job: Job<ResetPayload>
): Promise<void> {
  const { userId } = job.data;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { isReviewSandbox: true, deletedAt: true },
  });
  if (!user?.isReviewSandbox || user.deletedAt) {
    logger.warn('Review sandbox reset skipped: not a review account', {
      userId,
    });
    return;
  }

  await revokeAllSessions(userId);
  await forgetDevices(userId);
  await prisma.$transaction([
    prisma.savedBeneficiary.deleteMany({ where: { userId } }),
    prisma.user.update({
      where: { id: userId },
      data: { pinFailedAttempts: 0, pinLockedUntil: null },
    }),
  ]);
  await restoreBalance(userId, job.id ?? randomUUID());
}

/**
 * The ledger is append-only, so the balance is put back with adjustments, never by deleting
 * history. Card-funded money is taken out first so the opening balance is plain available money.
 */
async function restoreBalance(userId: string, jobId: string): Promise<void> {
  const key = `sandbox-reset-${jobId}`;
  const metadata = { sandboxReset: true };
  let balances = await getBalances(userId);

  if (balances.restricted.gt(0)) {
    await debitNow({
      userId,
      category: 'ADJUSTMENT',
      amount: balances.restricted,
      idempotencyKey: `${key}-restricted`,
      metadata,
    });
    balances = await getBalances(userId);
  }

  const difference = SANDBOX_OPENING_BALANCE.minus(balances.available);
  if (difference.gt(0)) {
    await creditNow({
      userId,
      category: 'ADJUSTMENT',
      amount: difference,
      bucket: 'AVAILABLE',
      idempotencyKey: `${key}-credit`,
      metadata,
    });
  } else if (difference.lt(0)) {
    await debitNow({
      userId,
      category: 'ADJUSTMENT',
      amount: difference.abs(),
      idempotencyKey: `${key}-debit`,
      metadata,
    });
  }
}

export function startUsersWorkers(): Worker[] {
  return [
    createWorker(QUEUES.maintenance, {
      [JOBS.maintenance.resetReviewSandbox]: resetReviewSandbox as (
        job: Job
      ) => Promise<unknown>,
    }),
  ];
}
