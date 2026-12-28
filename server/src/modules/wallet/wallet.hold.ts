import { AppError } from '../../common/errors';
import type { Tx } from '../../config/prisma';
import type { Transaction, Wallet } from '../../generated/prisma/client';
import { ledgerKey } from './wallet.constants';
import { postLegs, type Leg } from './wallet.ledger';

const BUCKETS = ['BONUS', 'RESTRICTED', 'AVAILABLE'] as const;

export async function release(
  db: Tx,
  wallet: Wallet,
  t: Transaction
): Promise<void> {
  const hold = await db.walletHold.findUnique({
    where: { transactionId: t.id },
  });
  if (hold?.status !== 'HELD')
    throw new AppError(
      'INTERNAL_ERROR',
      'The hold for this debit is missing or not held'
    );
  const from = {
    BONUS: hold.fromBonus,
    RESTRICTED: hold.fromRestricted,
    AVAILABLE: hold.fromAvailable,
  };
  const legs: Leg[] = BUCKETS.map((bucket) => ({
    bucket,
    direction: 'CREDIT',
    amount: from[bucket],
    category: 'RELEASE',
    key: ledgerKey('release', t.id, bucket, 'CREDIT'),
    description: `Released hold for ${t.reference}`,
  }));
  legs.push({
    bucket: 'LOCKED',
    direction: 'DEBIT',
    amount: hold.amount,
    category: 'RELEASE',
    key: ledgerKey('release', t.id, 'LOCKED', 'DEBIT'),
    description: `Released hold for ${t.reference}`,
  });
  await postLegs(db, wallet, t.id, legs);
  await db.walletHold.update({
    where: { transactionId: t.id },
    data: { status: 'RELEASED', releasedAt: new Date() },
  });
}

export async function capture(
  db: Tx,
  wallet: Wallet,
  t: Transaction
): Promise<void> {
  const hold = await db.walletHold.findUnique({
    where: { transactionId: t.id },
  });
  if (hold?.status !== 'HELD')
    throw new AppError(
      'INTERNAL_ERROR',
      'The hold for this debit is missing or not held'
    );
  await postLegs(db, wallet, t.id, [
    {
      bucket: 'LOCKED',
      direction: 'DEBIT',
      amount: t.amountNgn,
      category: t.category === 'WITHDRAWAL' ? 'WITHDRAWAL' : 'CAPTURE',
      key: ledgerKey('capture', t.id, 'LOCKED', 'DEBIT'),
      description: `Captured ${t.reference}`,
    },
    {
      bucket: 'LOCKED',
      direction: 'DEBIT',
      amount: t.feeNgn,
      category: 'FEE',
      key: ledgerKey('fee', t.id, 'LOCKED', 'DEBIT'),
      description: `Fee for ${t.reference}`,
    },
  ]);
  await db.walletHold.update({
    where: { transactionId: t.id },
    data: { status: 'CAPTURED', capturedAt: new Date() },
  });
}
