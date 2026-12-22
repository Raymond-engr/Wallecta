import { alertOps } from '../../common/utils/telegram';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { redis } from '../../config/redis';
import type { Transaction } from '../../generated/prisma/client';
import type { ProviderOutcome } from '../../providers/types';
import {
  DAY_MS,
  REVIEW_AFTER_MS,
  STALE_PENDING_MS,
  nextRequeryDelay,
} from './wallet.constants';
import type { CreditOptions } from './wallet.deposit';
import { verifyDeposit } from './wallet.funding';
import { dispatchPayout, settlePayout } from './wallet.payout';
import { getStatusResolver } from './wallet.resolvers';
import { settleTransaction } from './wallet.settlement';

const BATCH = 100;
/** A deposit is mostly settled by its webhook, so asking again is a safety net and runs slowly. */
const DEPOSIT_BACKOFF_MS = [5, 30, 120, 360, 720].map((m) => m * 60_000);

async function defer(t: Transaction, delayMs: number): Promise<void> {
  await prisma.transaction.updateMany({
    where: { id: t.id, status: { in: ['PENDING', 'PROCESSING'] } },
    data: {
      requeryCount: { increment: 1 },
      nextRequeryAt: new Date(Date.now() + delayMs),
    },
  });
}

async function flagStuck(t: Transaction): Promise<void> {
  const { count } = await prisma.transaction.updateMany({
    where: {
      id: t.id,
      needsReview: false,
      status: { in: ['PENDING', 'PROCESSING'] },
    },
    data: { needsReview: true, reviewReason: 'No final answer after 24 hours' },
  });
  if (count === 1)
    await alertOps(
      'A transaction has had no final answer for 24 hours',
      [
        `reference: ${t.reference}`,
        `category: ${t.category}`,
        `status: ${t.status}`,
      ],
      `stuck-${t.id}`
    );
}

async function requeryDeposit(
  t: Transaction,
  now: Date,
  opts: CreditOptions
): Promise<void> {
  try {
    const after = await verifyDeposit(t, opts);
    if (after.status !== 'PENDING' && after.status !== 'PROCESSING') return;
    if (after.needsReview) return;
  } catch (error) {
    // The vendor not knowing the reference, or being down, is not a decision.
    logger.warn('Could not verify a deposit', {
      reference: t.reference,
      message: error instanceof Error ? error.message : 'unknown',
    });
    // Held means the money was already seen: a lookup that fails never closes it.
    if (t.needsReview) return;
  }
  if (now.getTime() - t.createdAt.getTime() >= DAY_MS) {
    // Most unfinished deposits are checkouts the user walked away from: close them quietly.
    await settleTransaction(t.id, {
      status: 'failed',
      reason: 'The payment was not completed',
    });
    return;
  }
  const slot = Math.min(t.requeryCount, DEPOSIT_BACKOFF_MS.length - 1);
  await defer(t, DEPOSIT_BACKOFF_MS[slot] ?? DAY_MS);
}

/** Re-asks the vendor about one open transaction and applies the answer. Used by the sweeper and the admin retry. */
export async function requeryTransaction(
  t: Transaction,
  now: Date = new Date(),
  opts: CreditOptions = {}
): Promise<Transaction | void> {
  if (t.category === 'DEPOSIT') return requeryDeposit(t, now, opts);
  if (t.category === 'WITHDRAWAL' && t.status === 'PENDING') {
    // Never started: no money was sent, so start it again (the PROCESSING win keeps it to one send).
    const after = await dispatchPayout(t);
    if (after.status === 'PENDING')
      await defer(t, nextRequeryDelay(t.requeryCount + 1));
    return after;
  }
  const resolver = getStatusResolver(t.category);
  let outcome: ProviderOutcome = { status: 'pending' };
  if (resolver) {
    try {
      outcome = await resolver(t);
    } catch (error) {
      logger.warn('A status resolver failed', {
        reference: t.reference,
        message: error instanceof Error ? error.message : 'unknown',
      });
    }
  } else {
    // alertOps only de-duplicates for 5 minutes; this is a standing condition, so say it once a day.
    const first = await redis.set(
      `wallet:no-resolver:${t.category}`,
      '1',
      'EX',
      DAY_MS / 1000,
      'NX'
    );
    if (first)
      await alertOps(
        'No status resolver is registered for a pending category',
        [`category: ${t.category}`, `reference: ${t.reference}`],
        `no-resolver-${t.category}`
      );
  }
  const settle = t.category === 'WITHDRAWAL' ? settlePayout : settleTransaction;
  const after = await settle(t.id, outcome, { requery: true });
  const open = after.status === 'PENDING' || after.status === 'PROCESSING';
  if (open && now.getTime() - t.createdAt.getTime() >= REVIEW_AFTER_MS)
    await flagStuck(after);
  return after;
}

/**
 * Finds PROCESSING transactions whose time to ask again has come, and PENDING ones older than 5
 * minutes with no provider reference, and asks. A transaction flagged for review is left to a
 * person. One bad row never stops the others. `pending` never refunds.
 */
export async function sweepSettlements(
  now: Date = new Date()
): Promise<number> {
  const due = await prisma.transaction.findMany({
    where: {
      needsReview: false,
      OR: [
        { status: 'PROCESSING', nextRequeryAt: { lte: now } },
        {
          status: 'PENDING',
          providerRef: null,
          createdAt: { lt: new Date(now.getTime() - STALE_PENDING_MS) },
          OR: [{ nextRequeryAt: null }, { nextRequeryAt: { lte: now } }],
        },
      ],
    },
    orderBy: { createdAt: 'asc' },
    take: BATCH,
  });
  for (const t of due) {
    try {
      await requeryTransaction(t, now);
    } catch (error) {
      logger.error('Settlement sweep failed for a transaction', {
        reference: t.reference,
        message: error instanceof Error ? error.message : 'unknown',
      });
    }
  }
  if (due.length > 0) logger.info('Settlement sweep', { checked: due.length });
  return due.length;
}
