import { AppError } from '../../common/errors';
import type { Tx } from '../../config/prisma';
import { prisma } from '../../config/prisma';
import type {
  Prisma,
  Transaction,
  TransactionCategory,
} from '../../generated/prisma/client';
import {
  LEDGER_CATEGORY_OF,
  OUTFLOW_CATEGORIES,
  ledgerKey,
} from './wallet.constants';
import { withWalletTx } from './wallet.events';
import { getUserFacts } from './wallet.accounts';
import {
  ZERO,
  lockWallets,
  planSpend,
  postLegs,
  toBalances,
  type Leg,
} from './wallet.ledger';
import { assertOutflowAllowed } from './wallet.limits';
import { assertMoney, createRow, findExisting } from './wallet.rows';
import type {
  Balances,
  NewTransaction,
  SpendBucket,
  TransactionFilters,
} from './wallet.types';

// CONTRACTS section 8. Settlement (settle, begin, refund) is in wallet.settlement.ts.

export async function createWallet(userId: string, tx: Tx): Promise<void> {
  await tx.wallet.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}

export async function getBalances(userId: string): Promise<Balances> {
  const wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet) throw new AppError('NOT_FOUND', 'Wallet not found');
  return toBalances(wallet);
}

export const creditLedgerCategory = (category: TransactionCategory) =>
  LEDGER_CATEGORY_OF[category] ?? 'PAYOUT';
export const debitLedgerCategory = (category: TransactionCategory) =>
  category === 'WITHDRAWAL' || category === 'P2P' || category === 'ADJUSTMENT'
    ? category
    : 'CAPTURE';

const describe = (verb: string, t: { category: string; reference: string }) =>
  `${verb} ${t.category.toLowerCase()} ${t.reference}`;

/**
 * Takes the money out of the buckets this category may spend and parks it in `LOCKED` until the
 * provider answers. The same (user, idempotency key) returns the transaction made the first time.
 */
export async function reserveDebit(
  input: NewTransaction & { useBonus?: boolean },
  tx?: Tx
): Promise<Transaction> {
  assertMoney(input, 'DEBIT');
  const fee = input.fee ?? ZERO;
  const total = input.amount.add(fee);
  return withWalletTx(tx, async (db, events) => {
    const facts = await getUserFacts(input.userId, db);
    if (!facts) throw new AppError('NOT_FOUND', 'User not found');
    const wallet = (await lockWallets(db, [input.userId])).get(input.userId);
    if (!wallet) throw new AppError('NOT_FOUND', 'Wallet not found');
    const existing = await findExisting(db, { input, direction: 'DEBIT' });
    if (existing) return existing;

    if (OUTFLOW_CATEGORIES.includes(input.category))
      await assertOutflowAllowed(db, input.userId, facts.kycTier, total);
    const plan = planSpend(wallet, total, input.category, input.useBonus);

    const row = await createRow(db, {
      input,
      direction: 'DEBIT',
      status: 'PENDING',
    });
    await db.walletHold.create({
      data: {
        transactionId: row.id,
        walletId: wallet.id,
        amount: total,
        fromAvailable: plan.AVAILABLE,
        fromRestricted: plan.RESTRICTED,
        fromBonus: plan.BONUS,
      },
    });
    const legs: Leg[] = (['BONUS', 'RESTRICTED', 'AVAILABLE'] as const).map(
      (bucket) => ({
        bucket,
        direction: 'DEBIT',
        amount: plan[bucket],
        category: 'HOLD',
        key: ledgerKey('hold', row.id, bucket, 'DEBIT'),
        description: describe('Hold for', row),
      })
    );
    legs.push({
      bucket: 'LOCKED',
      direction: 'CREDIT',
      amount: total,
      category: 'HOLD',
      key: ledgerKey('hold', row.id, 'LOCKED', 'CREDIT'),
      description: describe('Hold for', row),
    });
    await postLegs(db, wallet, row.id, legs);
    events.push({ userId: input.userId, transactionId: row.id });
    return row;
  });
}

/** A credit that has not arrived yet. No money moves until `settleTransaction` succeeds. */
export async function openCredit(
  input: NewTransaction,
  tx?: Tx
): Promise<Transaction> {
  assertMoney(input, 'CREDIT');
  return withWalletTx(tx, async (db, events) => {
    await lockWallets(db, [input.userId]);
    const existing = await findExisting(db, { input, direction: 'CREDIT' });
    if (existing) return existing;
    const row = await createRow(db, {
      input,
      direction: 'CREDIT',
      status: 'PENDING',
    });
    events.push({ userId: input.userId, transactionId: row.id });
    return row;
  });
}

/** Puts money in now: a finished transaction in one step (referral bonus, admin credit, the receiving side of a transfer). */
export async function creditNow(
  input: NewTransaction & { bucket: SpendBucket },
  tx?: Tx
): Promise<Transaction> {
  assertMoney(input, 'CREDIT');
  const net = input.amount.sub(input.fee ?? ZERO);
  return withWalletTx(tx, async (db, events) => {
    const wallet = (await lockWallets(db, [input.userId])).get(input.userId);
    if (!wallet) throw new AppError('NOT_FOUND', 'Wallet not found');
    const existing = await findExisting(db, { input, direction: 'CREDIT' });
    if (existing) return existing;
    const row = await createRow(db, {
      input,
      direction: 'CREDIT',
      status: 'SUCCESS',
      settled: true,
    });
    await postLegs(db, wallet, row.id, [
      {
        bucket: input.bucket,
        direction: 'CREDIT',
        amount: net,
        category: creditLedgerCategory(input.category),
        key: ledgerKey('credit', row.id, input.bucket, 'CREDIT'),
        description: describe('Credit for', row),
      },
    ]);
    events.push({ userId: input.userId, transactionId: row.id });
    return row;
  });
}

/** Takes money out now: a finished debit in one step, with no provider to wait for. */
export async function debitNow(
  input: NewTransaction,
  tx?: Tx,
  only?: SpendBucket[]
): Promise<Transaction> {
  assertMoney(input, 'DEBIT');
  const total = input.amount.add(input.fee ?? ZERO);
  return withWalletTx(tx, async (db, events) => {
    const facts = await getUserFacts(input.userId, db);
    if (!facts) throw new AppError('NOT_FOUND', 'User not found');
    const wallet = (await lockWallets(db, [input.userId])).get(input.userId);
    if (!wallet) throw new AppError('NOT_FOUND', 'Wallet not found');
    const existing = await findExisting(db, { input, direction: 'DEBIT' });
    if (existing) return existing;
    if (OUTFLOW_CATEGORIES.includes(input.category))
      await assertOutflowAllowed(db, input.userId, facts.kycTier, total);
    const plan = planSpend(wallet, total, input.category, false, only);
    const row = await createRow(db, {
      input,
      direction: 'DEBIT',
      status: 'SUCCESS',
      settled: true,
    });
    const legs: Leg[] = (['RESTRICTED', 'AVAILABLE', 'BONUS'] as const).map(
      (bucket) => ({
        bucket,
        direction: 'DEBIT',
        amount: plan[bucket],
        category: debitLedgerCategory(input.category),
        key: ledgerKey('debit', row.id, bucket, 'DEBIT'),
        description: describe('Debit for', row),
      })
    );
    await postLegs(db, wallet, row.id, legs);
    events.push({ userId: input.userId, transactionId: row.id });
    return row;
  });
}

export async function getTransaction(
  userId: string,
  transactionId: string
): Promise<Transaction> {
  const row = await prisma.transaction.findFirst({
    where: { id: transactionId, userId },
  });
  if (!row) throw new AppError('NOT_FOUND', 'Transaction not found');
  return row;
}

/** One of the user's own transactions by its reference. Anyone else's, or none, is the same NOT_FOUND. */
export async function getTransactionByReference(
  userId: string,
  reference: string
): Promise<Transaction> {
  const wanted = reference.trim();
  const row = await prisma.transaction.findFirst({
    where: { userId, reference: { in: [wanted, wanted.toUpperCase()] } },
  });
  if (!row) throw new AppError('NOT_FOUND', 'Transaction not found');
  return row;
}

export async function listTransactions(
  userId: string,
  filters: TransactionFilters
): Promise<{ items: Transaction[]; total: number }> {
  const page = Math.max(filters.page ?? 1, 1);
  const limit = Math.min(Math.max(filters.limit ?? 20, 1), 100);
  const where: Prisma.TransactionWhereInput = {
    userId,
    ...(filters.category && { category: filters.category }),
    ...(filters.status && { status: filters.status }),
    ...((filters.from || filters.to) && {
      createdAt: {
        ...(filters.from && { gte: filters.from }),
        ...(filters.to && { lte: filters.to }),
      },
    }),
  };
  const [items, total] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.transaction.count({ where }),
  ]);
  return { items, total };
}
