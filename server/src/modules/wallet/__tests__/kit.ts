import { randomUUID } from 'node:crypto';
import { expect } from 'vitest';
import { createUser } from '../../../../tests/helpers/factories';
import { prisma } from '../../../config/prisma';
import { Prisma, type User } from '../../../generated/prisma/client';
import { ledgerCheck } from '../wallet.checks';
import { creditNow, createWallet } from '../wallet.service';
import type { SpendBucket } from '../wallet.types';

export const D = (value: string | number) => new Prisma.Decimal(value);
export const key = () => randomUUID();

type Options = {
  tier?: number;
  sandbox?: boolean;
  suspended?: boolean;
  deleted?: boolean;
  pin?: string;
  referredById?: string;
  /** Opening money per bucket, as decimal strings. */
  money?: Partial<Record<SpendBucket, string>>;
};

/** A user with a wallet and an opening balance made through the ledger, like any other credit. */
export async function makeUser(options: Options = {}): Promise<User> {
  const user = await createUser({
    kycTier: options.tier ?? 1,
    isReviewSandbox: options.sandbox,
    isSuspended: options.suspended,
    deletedAt: options.deleted ? new Date() : undefined,
    pin: options.pin,
  });
  if (options.referredById)
    await prisma.user.update({
      where: { id: user.id },
      data: { referredById: options.referredById },
    });
  await prisma.$transaction((tx) => createWallet(user.id, tx));
  for (const [bucket, amount] of Object.entries(options.money ?? {})) {
    await creditNow({
      userId: user.id,
      category: 'ADJUSTMENT',
      amount: D(amount),
      bucket: bucket as SpendBucket,
      idempotencyKey: key(),
    });
  }
  return user;
}

export async function balances(userId: string) {
  const w = await prisma.wallet.findUniqueOrThrow({ where: { userId } });
  return {
    available: w.availableBalance.toFixed(2),
    restricted: w.restrictedBalance.toFixed(2),
    bonus: w.bonusBalance.toFixed(2),
    locked: w.lockedBalance.toFixed(2),
  };
}

/** The cached balances must always equal what the ledger says. Call at the end of a money test. */
export async function expectLedgerIntact() {
  expect(await ledgerCheck()).toEqual([]);
}

export const ledgerOf = (transactionId: string) =>
  prisma.ledgerEntry.findMany({
    where: { transactionId },
    orderBy: { createdAt: 'asc' },
  });
