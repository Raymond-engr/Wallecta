import { afterAll, expect, it } from 'vitest';
import { env } from '../../src/config/env';
import { disconnectPrisma, prisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import { createUser, deleteUsers, truncateAll } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';

afterAll(async () => {
  await disconnectPrisma();
  await disconnectRedis();
});

/** A user whose wallet has a ledger entry: the case `DELETE` cannot clean up. */
async function userWithLedger() {
  const user = await createUser();
  const wallet = await prisma.wallet.create({ data: { userId: user.id } });
  const transaction = await prisma.transaction.create({
    data: {
      userId: user.id,
      reference: `WLT-${user.id.slice(0, 8)}`,
      direction: 'CREDIT',
      category: 'DEPOSIT',
      amountNgn: '1000.00',
    },
  });
  await prisma.ledgerEntry.create({
    data: {
      walletId: wallet.id,
      transactionId: transaction.id,
      direction: 'CREDIT',
      bucket: 'AVAILABLE',
      amount: '1000.00',
      balanceBefore: '0.00',
      balanceAfter: '1000.00',
      category: 'DEPOSIT',
      idempotencyKey: `ledger-${user.id}`,
      description: 'Test deposit',
    },
  });
  return user;
}

describeIntegration('test cleanup', () => {
  it('the ledger trigger blocks DELETE, so row-by-row cleanup cannot work', async () => {
    const user = await userWithLedger();
    await expect(
      prisma.ledgerEntry.deleteMany({ where: { wallet: { userId: user.id } } })
    ).rejects.toThrow();
    await expect(
      prisma.user.delete({ where: { id: user.id } })
    ).rejects.toThrow();
    await deleteUsers([user.id]);
  });

  it('deleteUsers removes a user with a wallet, a transaction and ledger entries', async () => {
    const user = await userWithLedger();
    await deleteUsers([user.id]);
    expect(await prisma.user.count({ where: { id: user.id } })).toBe(0);
    expect(await prisma.wallet.count()).toBe(0);
    expect(await prisma.transaction.count()).toBe(0);
    expect(await prisma.ledgerEntry.count()).toBe(0);
  });

  it('does nothing when the file made no users', async () => {
    const user = await createUser();
    await deleteUsers([]);
    expect(await prisma.user.count({ where: { id: user.id } })).toBe(1);
    await deleteUsers([user.id]);
  });

  it('empties every table but keeps the migration history', async () => {
    await prisma.systemSetting.create({
      data: { key: 'cleanup.test', value: 'x' },
    });
    await userWithLedger();
    await truncateAll();
    expect(await prisma.systemSetting.count()).toBe(0);
    expect(await prisma.user.count()).toBe(0);
    // Tables come from the catalog, so the list is not hard-coded here either.
    const tables = await prisma.$queryRaw<{ tablename: string }[]>`
      SELECT tablename FROM pg_tables WHERE schemaname = 'public'`;
    expect(tables.length).toBeGreaterThan(20);
  });

  it('the database it wipes is the test one', () => {
    expect(env.NODE_ENV).toBe('test');
    expect(new URL(env.DATABASE_URL).pathname).toMatch(/test/i);
  });
});
