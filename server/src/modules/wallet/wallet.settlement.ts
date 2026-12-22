import { AppError } from '../../common/errors';
import { alertOps } from '../../common/utils/telegram';
import { prisma, type Tx } from '../../config/prisma';
import {
  type Transaction,
  type TransactionStatus,
  type Wallet,
} from '../../generated/prisma/client';
import type { ProviderOutcome } from '../../providers/types';
import {
  OPEN_STATUSES,
  REQUERY_FIRST_MS,
  ledgerKey,
  nextRequeryDelay,
} from './wallet.constants';
import { notifyWalletChange, type WalletEvent } from './wallet.events';
import { ZERO, lockWallets, postLegs } from './wallet.ledger';
import {
  creditReferral,
  planReferral,
  type ReferralPlan,
} from './wallet.referral';
import { deriveProfit } from './wallet.revenue';
import { reread } from './wallet.rows';
import { capture, release } from './wallet.hold';
import { getUserFacts } from './wallet.accounts';
import { creditLedgerCategory } from './wallet.service';

export type SettleOptions = {
  /** Set by the sweeper: this answer came from asking the vendor again, so back off further. */
  requery?: boolean;
  /**
   * For a person closing a transaction: act only while it is still in one of these states.
   * Otherwise it moved while they were deciding, and nothing changes.
   */
  from?: TransactionStatus[];
  /** Runs in the same database transaction, only when this call released the money. */
  onReleased?: (db: Tx) => Promise<void>;
};

const OPEN: TransactionStatus[] = [...OPEN_STATUSES];
const TX_OPTIONS = { maxWait: 5_000, timeout: 20_000 };

/** PENDING -> PROCESSING. True only for the one caller that won it: only that caller may call the provider. */
export async function beginProviderCall(
  transactionId: string
): Promise<boolean> {
  return moveToProcessing(transactionId, ['PENDING']);
}

export async function moveToProcessing(
  transactionId: string,
  from: TransactionStatus[]
): Promise<boolean> {
  const { count } = await prisma.transaction.updateMany({
    where: { id: transactionId, status: { in: from } },
    data: {
      status: 'PROCESSING',
      nextRequeryAt: new Date(Date.now() + REQUERY_FIRST_MS),
    },
  });
  return count === 1;
}

/** Final and already agreeing with the answer, or an answer that says nothing yet. Nothing to do. */
function agrees(t: Transaction, outcome: ProviderOutcome): boolean {
  if (OPEN.includes(t.status)) return false;
  if (outcome.status === 'pending') return true;
  if (outcome.status === 'success') return t.status !== 'FAILED';
  return t.status !== 'SUCCESS';
}

const clip = (text: string) => text.slice(0, 200);

type Context = {
  db: Tx;
  wallet: Wallet;
  referrerWallet?: Wallet;
  referral: ReferralPlan | null;
  events: WalletEvent[];
  afterCommit: (() => Promise<void>)[];
  opts: SettleOptions;
};

async function flagConflict(
  ctx: Context,
  t: Transaction,
  outcome: ProviderOutcome
): Promise<Transaction> {
  const reason = clip(
    `The provider reported ${outcome.status} after this was ${t.status}`
  );
  const updated = await ctx.db.transaction.update({
    where: { id: t.id },
    data: { needsReview: true, reviewReason: reason },
  });
  ctx.events.push({ userId: t.userId, transactionId: t.id });
  ctx.afterCommit.push(() =>
    alertOps(
      'A provider outcome contradicts a final transaction',
      [
        `reference: ${t.reference}`,
        `status: ${t.status}`,
        `outcome: ${outcome.status}`,
      ],
      `settle-conflict-${t.id}`
    )
  );
  return updated;
}

async function applyPending(
  ctx: Context,
  t: Transaction,
  outcome: Extract<ProviderOutcome, { status: 'pending' }>
): Promise<Transaction> {
  if (t.status === 'PENDING_MANUAL_PAYOUT') return t;
  const requeryCount = ctx.opts.requery ? t.requeryCount + 1 : t.requeryCount;
  const delay =
    t.status === 'PENDING' ? REQUERY_FIRST_MS : nextRequeryDelay(requeryCount);
  await ctx.db.transaction.updateMany({
    where: { id: t.id, status: { in: ['PENDING', 'PROCESSING'] } },
    data: {
      status: 'PROCESSING',
      requeryCount,
      nextRequeryAt: new Date(Date.now() + delay),
      ...(outcome.providerRef &&
        !t.providerRef && { providerRef: outcome.providerRef }),
    },
  });
  ctx.events.push({ userId: t.userId, transactionId: t.id });
  return reread(ctx.db, t.id);
}

async function applyFailed(
  ctx: Context,
  t: Transaction,
  outcome: Extract<ProviderOutcome, { status: 'failed' }>
): Promise<Transaction> {
  // Conditional on the row itself: `beginProviderCall` does not take the wallet lock.
  const claimed = await ctx.db.transaction.updateMany({
    where: { id: t.id, status: { in: ctx.opts.from ?? OPEN } },
    data: {
      status: 'FAILED',
      failureReason: clip(outcome.reason),
      settledAt: new Date(),
      nextRequeryAt: null,
      ...(outcome.providerRef &&
        !t.providerRef && { providerRef: outcome.providerRef }),
    },
  });
  if (claimed.count !== 1) return reread(ctx.db, t.id);
  if (t.direction === 'DEBIT') await release(ctx.db, ctx.wallet, t);
  await ctx.opts.onReleased?.(ctx.db);
  ctx.events.push({ userId: t.userId, transactionId: t.id });
  return reread(ctx.db, t.id);
}

async function applySuccess(
  ctx: Context,
  t: Transaction,
  outcome: Extract<ProviderOutcome, { status: 'success' }>
): Promise<Transaction> {
  const cost = outcome.costNgn;
  const profit =
    cost === undefined
      ? null
      : deriveProfit({
          category: t.category,
          direction: t.direction,
          amount: t.amountNgn,
          fee: t.feeNgn,
          cost,
        });
  const claimed = await ctx.db.transaction.updateMany({
    where: { id: t.id, status: { in: OPEN } },
    data: {
      status: 'SUCCESS',
      settledAt: new Date(),
      nextRequeryAt: null,
      failureReason: null,
      ...(outcome.providerRef && { providerRef: outcome.providerRef }),
      ...(cost !== undefined && { costNgn: cost }),
      ...(profit && { profitSpreadNgn: profit }),
    },
  });
  if (claimed.count !== 1) return reread(ctx.db, t.id);
  if (t.direction === 'DEBIT') {
    await capture(ctx.db, ctx.wallet, t);
  } else {
    await postLegs(ctx.db, ctx.wallet, t.id, [
      {
        bucket: 'AVAILABLE',
        direction: 'CREDIT',
        amount: t.amountNgn.sub(t.feeNgn),
        category: creditLedgerCategory(t.category),
        key: ledgerKey('credit', t.id, 'AVAILABLE', 'CREDIT'),
        description: `Credit for ${t.category.toLowerCase()} ${t.reference}`,
      },
    ]);
  }
  const earned = profit ?? t.profitSpreadNgn;
  if (ctx.referral && ctx.referrerWallet) {
    const bonus = await creditReferral(ctx.db, {
      source: t,
      profit: earned,
      plan: ctx.referral,
      referrerWallet: ctx.referrerWallet,
    });
    if (bonus)
      ctx.events.push({ userId: bonus.userId, transactionId: bonus.id });
  }
  ctx.events.push({ userId: t.userId, transactionId: t.id });
  return reread(ctx.db, t.id);
}

/** A credit that cannot be paid into the wallet it is for: left as it is, flagged, and ops are told. No money moves. */
async function holdForReview(
  t: Transaction,
  reason: string
): Promise<Transaction> {
  const { count } = await prisma.transaction.updateMany({
    where: { id: t.id, needsReview: false, status: { in: OPEN } },
    data: { needsReview: true, reviewReason: reason },
  });
  if (count === 1)
    await alertOps(
      'A credit was not paid in',
      [`reference: ${t.reference}`, `reason: ${reason}`],
      `credit-held-${t.id}`
    );
  return reread(prisma, t.id);
}

/**
 * Applies what the provider said. Every change is a conditional update, taken with the wallet
 * locked, so two callers racing (the request, the webhook, the sweeper) settle once. An answer
 * that contradicts a final state moves no money: it sets `needsReview` and alerts ops. `pending`
 * never refunds.
 */
export async function settleTransaction(
  transactionId: string,
  outcome: ProviderOutcome,
  opts: SettleOptions = {}
): Promise<Transaction> {
  const seen = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });
  if (!seen) throw new AppError('NOT_FOUND', 'Transaction not found');
  if (agrees(seen, outcome)) return seen;
  if (
    outcome.status === 'success' &&
    seen.direction === 'CREDIT' &&
    OPEN.includes(seen.status) &&
    (await getUserFacts(seen.userId))?.deleted
  )
    return holdForReview(
      seen,
      'The account was deleted before this credit arrived'
    );

  const guess =
    outcome.status === 'success'
      ? ((outcome.costNgn !== undefined
          ? deriveProfit({
              category: seen.category,
              direction: seen.direction,
              amount: seen.amountNgn,
              fee: seen.feeNgn,
              cost: outcome.costNgn,
            })
          : null) ?? seen.profitSpreadNgn)
      : ZERO;
  const referral =
    outcome.status === 'success' && OPEN.includes(seen.status)
      ? await planReferral(seen, guess)
      : null;

  const events: WalletEvent[] = [];
  const afterCommit: (() => Promise<void>)[] = [];
  const row = await prisma.$transaction(async (db) => {
    const wallets = await lockWallets(db, [
      seen.userId,
      ...(referral ? [referral.referrerId] : []),
    ]);
    const wallet = wallets.get(seen.userId);
    if (!wallet) throw new AppError('NOT_FOUND', 'Wallet not found');
    const ctx: Context = {
      db,
      wallet,
      referrerWallet: referral ? wallets.get(referral.referrerId) : undefined,
      referral,
      events,
      afterCommit,
      opts,
    };
    const t = await reread(db, transactionId);
    if (opts.from && !opts.from.includes(t.status)) return t;
    if (!OPEN.includes(t.status))
      return agrees(t, outcome) ? t : flagConflict(ctx, t, outcome);
    if (outcome.status === 'pending') return applyPending(ctx, t, outcome);
    if (outcome.status === 'failed') return applyFailed(ctx, t, outcome);
    return applySuccess(ctx, t, outcome);
  }, TX_OPTIONS);

  await notifyWalletChange(events);
  for (const task of afterCommit) await task();
  return row;
}
