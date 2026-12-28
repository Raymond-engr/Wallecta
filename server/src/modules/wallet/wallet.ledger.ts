import { AppError } from '../../common/errors';
import { prisma, type Tx } from '../../config/prisma';
import {
  Prisma,
  type LedgerBucket,
  type LedgerCategory,
  type TransactionCategory,
  type Wallet,
} from '../../generated/prisma/client';
import { SPEND_ORDER } from './wallet.constants';
import type { Balances, SpendBucket } from './wallet.types';

export const ZERO = new Prisma.Decimal(0);
export type BucketAmounts = Record<SpendBucket, Prisma.Decimal>;

export type Leg = {
  bucket: LedgerBucket;
  direction: 'CREDIT' | 'DEBIT';
  amount: Prisma.Decimal;
  category: LedgerCategory;
  key: string;
  description: string;
  metadata?: Prisma.InputJsonObject;
};

/** Runs `fn` in the caller's transaction, or opens one. Locks can wait, so the timeout is generous. */
export function inTransaction<T>(
  tx: Tx | undefined,
  fn: (db: Tx) => Promise<T>
): Promise<T> {
  if (tx) return fn(tx);
  return prisma.$transaction(fn, { maxWait: 5_000, timeout: 20_000 });
}

/**
 * Locks the wallet rows of these users, lowest wallet id first (two wallets are always locked in
 * the same order, so two transfers between the same people cannot deadlock), and returns them
 * read AFTER the lock. This is the only place a wallet is locked.
 */
export async function lockWallets(
  db: Tx,
  userIds: string[]
): Promise<Map<string, Wallet>> {
  const unique = [...new Set(userIds)];
  const rows = await db.wallet.findMany({
    where: { userId: { in: unique } },
    select: { id: true, userId: true },
    orderBy: { id: 'asc' },
  });
  if (rows.length !== unique.length)
    throw new AppError('NOT_FOUND', 'Wallet not found');
  for (const row of rows) {
    await db.$queryRaw`SELECT id FROM wallets WHERE id = ${row.id}::uuid FOR UPDATE`;
  }
  const fresh = await db.wallet.findMany({
    where: { id: { in: rows.map((r) => r.id) } },
  });
  return new Map(fresh.map((wallet) => [wallet.userId, wallet]));
}

export function bucketBalance(
  wallet: Wallet,
  bucket: LedgerBucket
): Prisma.Decimal {
  switch (bucket) {
    case 'AVAILABLE':
      return wallet.availableBalance;
    case 'RESTRICTED':
      return wallet.restrictedBalance;
    case 'BONUS':
      return wallet.bonusBalance;
    case 'LOCKED':
      return wallet.lockedBalance;
  }
}

export function toBalances(wallet: Wallet): Balances {
  return {
    available: wallet.availableBalance,
    restricted: wallet.restrictedBalance,
    bonus: wallet.bonusBalance,
    locked: wallet.lockedBalance,
  };
}

/**
 * Writes the ledger entries (each with balance before and after) and updates the cached balances
 * in one statement. The wallet must already be locked. A leg of zero is skipped. A key that
 * already exists violates the unique index and aborts the transaction: a leg is only posted by
 * the one caller that won the conditional status change.
 */
export async function postLegs(
  db: Tx,
  wallet: Wallet,
  transactionId: string | null,
  legs: Leg[]
): Promise<Wallet> {
  const live = legs.filter((leg) => leg.amount.gt(0));
  if (live.length === 0) return wallet;
  const balances: Record<LedgerBucket, Prisma.Decimal> = {
    AVAILABLE: wallet.availableBalance,
    RESTRICTED: wallet.restrictedBalance,
    BONUS: wallet.bonusBalance,
    LOCKED: wallet.lockedBalance,
  };
  const entries: Prisma.LedgerEntryCreateManyInput[] = [];
  for (const leg of live) {
    const before = balances[leg.bucket];
    const after =
      leg.direction === 'CREDIT'
        ? before.add(leg.amount)
        : before.sub(leg.amount);
    if (after.lt(0)) throw new AppError('INSUFFICIENT_FUNDS');
    balances[leg.bucket] = after;
    entries.push({
      walletId: wallet.id,
      transactionId,
      direction: leg.direction,
      bucket: leg.bucket,
      amount: leg.amount,
      balanceBefore: before,
      balanceAfter: after,
      category: leg.category,
      idempotencyKey: leg.key,
      description: leg.description,
      ...(leg.metadata && { metadata: leg.metadata }),
    });
  }
  await db.ledgerEntry.createMany({ data: entries });
  return db.wallet.update({
    where: { id: wallet.id },
    data: {
      availableBalance: balances.AVAILABLE,
      restrictedBalance: balances.RESTRICTED,
      bonusBalance: balances.BONUS,
      lockedBalance: balances.LOCKED,
      version: { increment: 1 },
    },
  });
}

/** How a debit is split over the buckets this category may spend. Throws INSUFFICIENT_FUNDS. */
export function planSpend(
  wallet: Wallet,
  total: Prisma.Decimal,
  category: TransactionCategory,
  useBonus = false,
  only?: SpendBucket[]
): BucketAmounts {
  const plan: BucketAmounts = {
    AVAILABLE: ZERO,
    RESTRICTED: ZERO,
    BONUS: ZERO,
  };
  let remaining = total;
  // Buckets the caller names (a staff adjustment) are used as named. The opt-in is for users.
  const order =
    only ??
    SPEND_ORDER[category].filter((bucket) => bucket !== 'BONUS' || useBonus);
  for (const bucket of order) {
    if (remaining.lte(0)) break;
    const take = Prisma.Decimal.min(remaining, bucketBalance(wallet, bucket));
    if (take.gt(0)) {
      plan[bucket] = take;
      remaining = remaining.sub(take);
    }
  }
  if (remaining.gt(0)) throw new AppError('INSUFFICIENT_FUNDS');
  return plan;
}

export const BUCKETS: SpendBucket[] = ['BONUS', 'RESTRICTED', 'AVAILABLE'];
