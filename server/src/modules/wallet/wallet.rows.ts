import { AppError } from '../../common/errors';
import { newReference } from '../../common/utils/reference';
import type { Tx } from '../../config/prisma';
import {
  type Prisma,
  type Transaction,
  type TransactionStatus,
} from '../../generated/prisma/client';
import { ZERO } from './wallet.ledger';
import { deriveProfit } from './wallet.revenue';
import type { NewTransaction } from './wallet.types';

type Direction = 'CREDIT' | 'DEBIT';

const wholeKobo = (value: Prisma.Decimal) => value.decimalPlaces() <= 2;

/** Rejects what no caller should send: zero or negative money, a fraction of a kobo, a fee that eats a credit. */
export function assertMoney(input: NewTransaction, direction: Direction): void {
  const { amount } = input;
  const fee = input.fee ?? ZERO;
  const cost = input.cost ?? ZERO;
  const bad = (message: string) => new AppError('INTERNAL_ERROR', message);
  if (!amount.gt(0) || !wholeKobo(amount))
    throw bad('Amount must be a positive naira value');
  if (fee.lt(0) || !wholeKobo(fee)) throw bad('Fee must be zero or more');
  if (cost.lt(0) || !wholeKobo(cost)) throw bad('Cost must be zero or more');
  if (direction === 'CREDIT' && amount.sub(fee).lte(0))
    throw bad('The fee would leave nothing to credit');
}

/**
 * The transaction this request already made, if any: the same (user, idempotency key) or the
 * same reference. Call it with the wallet locked, so two requests with one key cannot both create.
 * A key or reference reused for a different transaction is an error, never a silent replay.
 */
export async function findExisting(
  db: Tx,
  args: {
    input: NewTransaction;
    direction: Direction;
  }
): Promise<Transaction | null> {
  const { input, direction } = args;
  const or: Prisma.TransactionWhereInput[] = [];
  if (input.idempotencyKey)
    or.push({ userId: input.userId, idempotencyKey: input.idempotencyKey });
  if (input.reference) or.push({ reference: input.reference });
  if (or.length === 0) return null;
  const row = await db.transaction.findFirst({ where: { OR: or } });
  if (!row) return null;
  if (row.userId !== input.userId)
    throw new AppError('CONFLICT', 'This reference is already in use');
  if (
    row.category !== input.category ||
    row.direction !== direction ||
    !row.amountNgn.equals(input.amount)
  )
    throw new AppError('IDEMPOTENCY_KEY_REUSED');
  return row;
}

export function createRow(
  db: Tx,
  args: {
    input: NewTransaction;
    direction: Direction;
    status: TransactionStatus;
    counterpartyUserId?: string;
    settled?: boolean;
  }
): Promise<Transaction> {
  const { input, direction } = args;
  const fee = input.fee ?? ZERO;
  const cost = input.cost ?? ZERO;
  const derived = deriveProfit({
    category: input.category,
    direction,
    amount: input.amount,
    fee,
    cost,
  });
  return db.transaction.create({
    data: {
      userId: input.userId,
      reference: input.reference ?? newReference(),
      idempotencyKey: input.idempotencyKey ?? null,
      direction,
      category: input.category,
      status: args.status,
      amountNgn: input.amount,
      feeNgn: fee,
      costNgn: cost,
      profitSpreadNgn:
        input.profitSpread ?? (input.cost ? derived : null) ?? ZERO,
      ...(input.pricingSnapshot && { pricingSnapshot: input.pricingSnapshot }),
      providerName: input.providerName ?? null,
      counterpartyUserId: args.counterpartyUserId ?? null,
      ...(input.metadata && { metadata: input.metadata }),
      settledAt: args.settled ? new Date() : null,
    },
  });
}

export function reread(db: Tx, id: string): Promise<Transaction> {
  return db.transaction.findUniqueOrThrow({ where: { id } });
}
