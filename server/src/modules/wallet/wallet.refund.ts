import { AppError } from '../../common/errors';
import { writeAudit } from '../../common/utils/audit';
import { prisma } from '../../config/prisma';
import type { Prisma, Transaction } from '../../generated/prisma/client';
import { ledgerKey } from './wallet.constants';
import { notifyWalletChange, type WalletEvent } from './wallet.events';
import { ZERO, lockWallets, postLegs, type Leg } from './wallet.ledger';
import { reread } from './wallet.rows';

const BUCKETS = ['BONUS', 'RESTRICTED', 'AVAILABLE'] as const;
const TX_OPTIONS = { maxWait: 5_000, timeout: 20_000 };

/**
 * Gives a successful debit back, to the buckets it came from. The amount is what the ledger still
 * shows as taken from those buckets, so asking twice returns the same row and never pays twice.
 * A transfer between users cannot be refunded here: the other side already has the money.
 */
export async function refundTransaction(
  transactionId: string,
  args: { reason: string; actorId?: string }
): Promise<Transaction> {
  const seen = await prisma.transaction.findUnique({
    where: { id: transactionId },
  });
  if (!seen) throw new AppError('NOT_FOUND', 'Transaction not found');
  if (seen.status === 'REFUNDED') return seen;
  if (
    seen.status !== 'SUCCESS' ||
    seen.direction !== 'DEBIT' ||
    seen.category === 'P2P'
  )
    throw new AppError(
      'CONFLICT',
      'Only a successful purchase or withdrawal can be refunded'
    );

  const events: WalletEvent[] = [];
  const row = await prisma.$transaction(async (db) => {
    const wallet = (await lockWallets(db, [seen.userId])).get(seen.userId);
    if (!wallet) throw new AppError('NOT_FOUND', 'Wallet not found');
    const t = await reread(db, transactionId);
    if (t.status === 'REFUNDED') return t;
    if (t.status !== 'SUCCESS')
      throw new AppError(
        'CONFLICT',
        'This transaction changed. Look at it again'
      );
    const sums = await db.ledgerEntry.groupBy({
      by: ['bucket', 'direction'],
      where: { transactionId: t.id, bucket: { not: 'LOCKED' } },
      _sum: { amount: true },
    });
    const net: Record<string, Prisma.Decimal> = {};
    for (const s of sums) {
      const sign = s.direction === 'DEBIT' ? 1 : -1;
      net[s.bucket] = (net[s.bucket] ?? ZERO).add(
        (s._sum.amount ?? ZERO).mul(sign)
      );
    }
    const legs: Leg[] = BUCKETS.map((bucket) => ({
      bucket,
      direction: 'CREDIT',
      amount: net[bucket] ?? ZERO,
      category: 'REFUND',
      key: ledgerKey('refund', t.id, bucket, 'CREDIT'),
      description: `Refund of ${t.reference}`,
    }));
    if (!legs.some((leg) => leg.amount.gt(0)))
      throw new AppError('CONFLICT', 'There is nothing to refund');
    const claimed = await db.transaction.updateMany({
      where: { id: t.id, status: 'SUCCESS' },
      data: {
        status: 'REFUNDED',
        metadata: {
          ...(typeof t.metadata === 'object' &&
          t.metadata !== null &&
          !Array.isArray(t.metadata)
            ? t.metadata
            : {}),
          refund: {
            reason: args.reason,
            actorId: args.actorId ?? null,
            at: new Date().toISOString(),
          },
        },
      },
    });
    if (claimed.count !== 1) return reread(db, t.id);
    await postLegs(db, wallet, t.id, legs);
    if (args.actorId)
      await writeAudit(db, {
        actorId: args.actorId,
        action: 'wallet.refund',
        entityType: 'Transaction',
        entityId: t.id,
        reason: args.reason,
        before: { status: 'SUCCESS' },
        after: { status: 'REFUNDED' },
      });
    events.push({ userId: t.userId, transactionId: t.id });
    return reread(db, t.id);
  }, TX_OPTIONS);
  await notifyWalletChange(events);
  return row;
}
