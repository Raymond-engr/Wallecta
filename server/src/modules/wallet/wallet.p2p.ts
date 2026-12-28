import { AppError } from '../../common/errors';
import { newReference } from '../../common/utils/reference';
import { toMoneyString } from '../../common/utils/money';
import { logger } from '../../config/logger';
import type { Prisma, Transaction } from '../../generated/prisma/client';
import { enqueueNotification } from '../../queues';
import { getUserFacts } from './wallet.accounts';
import { ledgerKey } from './wallet.constants';
import { withWalletTx } from './wallet.events';
import { lockWallets, planSpend, postLegs } from './wallet.ledger';
import { assertOutflowAllowed } from './wallet.limits';
import { assertMoney, createRow, findExisting } from './wallet.rows';

const NOTE_MAX = 100;

export type P2PArgs = {
  fromUserId: string;
  toUserId: string;
  amount: Prisma.Decimal;
  note?: string;
  /** The client's key. The same key returns the same pair of transactions. */
  idempotencyKey?: string;
  reference?: string;
};

const notFound = () => new AppError('NOT_FOUND', 'Recipient not found');

/**
 * Moves money between two wallets in one database transaction: both rows locked lowest id first,
 * a SUCCESS debit for the sender and a SUCCESS credit for the receiver. Only AVAILABLE money can
 * be sent. The sender needs Tier 1 and room under their daily limit. A review sandbox account
 * can only send to another sandbox account, and a recipient that is deleted, suspended or on the
 * wrong side of that line is simply "not found".
 */
export async function transferP2P(
  args: P2PArgs
): Promise<{ debit: Transaction; credit: Transaction }> {
  const { fromUserId, toUserId, amount } = args;
  if (fromUserId === toUserId)
    throw new AppError('VALIDATION_ERROR', 'You cannot send money to yourself');
  const note = args.note?.trim().slice(0, NOTE_MAX) || undefined;
  const debitInput = {
    userId: fromUserId,
    category: 'P2P' as const,
    amount,
    reference: args.reference,
    idempotencyKey: args.idempotencyKey,
    ...(note && { metadata: { note } }),
  };
  assertMoney(debitInput, 'DEBIT');

  const [from, to] = await Promise.all([
    getUserFacts(fromUserId),
    getUserFacts(toUserId),
  ]);
  if (!from) throw new AppError('NOT_FOUND', 'User not found');
  if (from.kycTier < 1)
    throw new AppError(
      'KYC_TIER_REQUIRED',
      'Tier 1 verification is required to send money',
      [{ field: 'kycTier', message: 'Tier 1 required' }],
      { requiredTier: 1, currentTier: from.kycTier }
    );
  if (!to || to.deleted || to.isSuspended || to.role !== 'USER')
    throw notFound();
  if (from.isReviewSandbox !== to.isReviewSandbox) throw notFound();

  const creditKey = args.idempotencyKey
    ? `p2p-in:${fromUserId}:${args.idempotencyKey}`
    : undefined;
  const result = await withWalletTx(undefined, async (db, events) => {
    const wallets = await lockWallets(db, [fromUserId, toUserId]);
    const sender = wallets.get(fromUserId);
    const receiver = wallets.get(toUserId);
    if (!sender || !receiver)
      throw new AppError('NOT_FOUND', 'Wallet not found');

    const existing = await findExisting(db, {
      input: debitInput,
      direction: 'DEBIT',
    });
    if (existing) {
      const credit = await db.transaction.findFirst({
        where: {
          userId: toUserId,
          counterpartyUserId: fromUserId,
          category: 'P2P',
          direction: 'CREDIT',
          ...(creditKey
            ? { idempotencyKey: creditKey }
            : { amountNgn: amount, createdAt: { gte: existing.createdAt } }),
        },
        orderBy: { createdAt: 'asc' },
      });
      if (!credit)
        throw new AppError('INTERNAL_ERROR', 'The transfer is incomplete');
      return { debit: existing, credit, fresh: false };
    }

    await assertOutflowAllowed(db, fromUserId, from.kycTier, amount);
    const plan = planSpend(sender, amount, 'P2P');
    const debit = await createRow(db, {
      input: debitInput,
      direction: 'DEBIT',
      status: 'SUCCESS',
      counterpartyUserId: toUserId,
      settled: true,
    });
    const credit = await createRow(db, {
      input: {
        userId: toUserId,
        category: 'P2P',
        amount,
        reference: newReference(),
        idempotencyKey: creditKey,
        ...(note && { metadata: { note } }),
      },
      direction: 'CREDIT',
      status: 'SUCCESS',
      counterpartyUserId: fromUserId,
      settled: true,
    });
    await postLegs(db, sender, debit.id, [
      {
        bucket: 'AVAILABLE',
        direction: 'DEBIT',
        amount: plan.AVAILABLE,
        category: 'P2P',
        key: ledgerKey('p2p', debit.id, 'AVAILABLE', 'DEBIT'),
        description: `Sent to a user ${debit.reference}`,
      },
    ]);
    await postLegs(db, receiver, credit.id, [
      {
        bucket: 'AVAILABLE',
        direction: 'CREDIT',
        amount,
        category: 'P2P',
        key: ledgerKey('p2p', credit.id, 'AVAILABLE', 'CREDIT'),
        description: `Received from a user ${credit.reference}`,
      },
    ]);
    events.push(
      { userId: fromUserId, transactionId: debit.id },
      { userId: toUserId, transactionId: credit.id }
    );
    return { debit, credit, fresh: true };
  });

  if (result.fresh) {
    await enqueueNotification({
      userId: toUserId,
      type: 'P2P_RECEIVED',
      title: 'You received money',
      body: `₦${toMoneyString(amount)} was added to your wallet`,
      data: { reference: result.credit.reference },
    }).catch((error: unknown) =>
      logger.warn('Could not queue the transfer notification', {
        message: error instanceof Error ? error.message : 'unknown',
      })
    );
  }
  return { debit: result.debit, credit: result.credit };
}
