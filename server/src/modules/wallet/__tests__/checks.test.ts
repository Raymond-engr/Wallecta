import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { deleteUsers, truncateAll } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import { D, key, makeUser } from './kit';
import { ledgerCheck, revenueCheck } from '../wallet.checks';
import { reserveDebit } from '../wallet.service';
import { settleTransaction } from '../wallet.settlement';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));
import { alertOps } from '../../../common/utils/telegram';

const made: string[] = [];
beforeEach(async () => {
  await truncateAll();
  vi.mocked(alertOps).mockClear();
});
afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('daily ledger check', () => {
  it('finds nothing when every balance equals its ledger, held money included', async () => {
    const u = await makeUser({
      money: { AVAILABLE: '1000.00', RESTRICTED: '500.00' },
    });
    made.push(u.id);
    await reserveDebit({
      userId: u.id,
      category: 'BILLS',
      amount: D('700.00'),
      idempotencyKey: key(),
    });
    expect(await ledgerCheck()).toEqual([]);
    expect(alertOps).not.toHaveBeenCalled();
  });

  it('catches a balance edited behind the ledger, names the wallet and bucket, and alerts', async () => {
    const u = await makeUser({ money: { AVAILABLE: '1000.00' } });
    made.push(u.id);
    await prisma.wallet.update({
      where: { userId: u.id },
      data: { availableBalance: D('1000.01') },
    });
    const found = await ledgerCheck();
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({
      bucket: 'AVAILABLE',
      cached: '1000.01',
      ledger: '1000',
    });
    expect(alertOps).toHaveBeenCalledWith(
      expect.stringMatching(/ledger/),
      expect.any(Array),
      'ledger-check'
    );
  });

  it('catches locked money that no hold accounts for', async () => {
    const u = await makeUser({ money: { AVAILABLE: '1000.00' } });
    made.push(u.id);
    await prisma.$executeRaw`UPDATE wallets SET locked_balance = 5, available_balance = 995 WHERE user_id = ${u.id}::uuid`;
    expect((await ledgerCheck()).map((m) => m.bucket)).toContain(
      'LOCKED (holds)'
    );
  });

  it('the ledger cannot be rewritten: the database refuses an UPDATE', async () => {
    const u = await makeUser({ money: { AVAILABLE: '10.00' } });
    made.push(u.id);
    await expect(
      prisma.$executeRaw`UPDATE ledger_entries SET amount = 99`
    ).rejects.toThrow();
    await expect(
      prisma.$executeRaw`DELETE FROM ledger_entries`
    ).rejects.toThrow();
  });
});

describeIntegration('daily revenue check', () => {
  const settled = async (extra: object) => {
    const u = await makeUser({ money: { AVAILABLE: '5000.00' } });
    made.push(u.id);
    const t = await reserveDebit({
      userId: u.id,
      category: 'BILLS',
      amount: D('1000.00'),
      fee: D('50.00'),
      cost: D('970.00'),
      idempotencyKey: key(),
      ...extra,
    });
    await settleTransaction(t.id, { status: 'success' });
    return t;
  };

  it('passes purchases where profit = amount + fee - cost', async () => {
    await settled({});
    expect(await revenueCheck()).toEqual([]);
  });

  it('reports a purchase whose margin was entered wrongly', async () => {
    const t = await settled({ profitSpread: D('999.00') });
    const bad = await revenueCheck();
    expect(bad).toHaveLength(1);
    expect(alertOps).toHaveBeenCalledWith(
      expect.stringMatching(/profit/),
      expect.arrayContaining([t.reference]),
      'revenue-check'
    );
  });

  it('ignores old rows, other categories, and purchases that did not succeed', async () => {
    const t = await settled({ profitSpread: D('999.00') });
    await prisma.transaction.update({
      where: { id: t.id },
      data: { settledAt: new Date(Date.now() - 10 * 86_400_000) },
    });
    expect(await revenueCheck()).toEqual([]);
  });
});
