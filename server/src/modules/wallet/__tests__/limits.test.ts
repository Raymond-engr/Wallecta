import { afterAll, describe, expect, it, vi } from 'vitest';
import { deleteUsers } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import { balances, D, key, makeUser } from './kit';
import { startOfLagosDay } from '../wallet.constants';
import { assertFundingAllowed, fundedToday } from '../wallet.limits';
import { reserveDebit } from '../wallet.service';
import { settleTransaction } from '../wallet.settlement';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));

const made: string[] = [];
const user = async (o: Parameters<typeof makeUser>[0]) => {
  const u = await makeUser(o);
  made.push(u.id);
  return u;
};
const spend = (
  userId: string,
  amount: string,
  category: 'BILLS' | 'ADJUSTMENT' = 'BILLS'
) =>
  reserveDebit({ userId, category, amount: D(amount), idempotencyKey: key() });

afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describe('startOfLagosDay', () => {
  it('is midnight in Lagos (UTC+1, no daylight saving)', () => {
    expect(
      startOfLagosDay(new Date('2026-12-16T12:00:00Z')).toISOString()
    ).toBe('2026-12-15T23:00:00.000Z');
    expect(
      startOfLagosDay(new Date('2026-12-16T22:59:59Z')).toISOString()
    ).toBe('2026-12-15T23:00:00.000Z');
    expect(
      startOfLagosDay(new Date('2026-12-16T23:00:00Z')).toISOString()
    ).toBe('2026-12-16T23:00:00.000Z');
    expect(
      startOfLagosDay(new Date('2026-07-01T00:30:00Z')).toISOString()
    ).toBe('2026-06-30T23:00:00.000Z');
  });
});

describeIntegration('daily limits (tier 0 is NGN 50,000)', () => {
  it('stops a Tier 0 user going over the limit, and says how much room is left', async () => {
    const u = await user({ tier: 0, money: { AVAILABLE: '200000.00' } });
    await spend(u.id, '30000.00');
    await expect(spend(u.id, '30000.00')).rejects.toMatchObject({
      code: 'LIMIT_EXCEEDED',
      data: {
        limitNgn: '50000.00',
        usedTodayNgn: '30000.00',
        remainingNgn: '20000.00',
      },
    });
    await spend(u.id, '20000.00'); // exactly the rest is allowed
    expect((await balances(u.id)).locked).toBe('50000.00');
  });

  it('gives higher tiers more room', async () => {
    const u = await user({ tier: 1, money: { AVAILABLE: '600000.00' } });
    await spend(u.id, '400000.00');
    await expect(spend(u.id, '150000.00')).rejects.toMatchObject({
      code: 'LIMIT_EXCEEDED',
    });
  });

  it('counts the fee, and a failed transaction frees its room', async () => {
    const u = await user({ tier: 0, money: { AVAILABLE: '200000.00' } });
    const t = await reserveDebit({
      userId: u.id,
      category: 'BILLS',
      amount: D('49950.00'),
      fee: D('50.00'),
      idempotencyKey: key(),
    });
    await expect(spend(u.id, '1.00')).rejects.toMatchObject({
      code: 'LIMIT_EXCEEDED',
    });
    await settleTransaction(t.id, { status: 'failed', reason: 'no' });
    await expect(spend(u.id, '1.00')).resolves.toMatchObject({
      status: 'PENDING',
    });
  });

  it('cannot be beaten by parallel requests', async () => {
    const u = await user({ tier: 0, money: { AVAILABLE: '500000.00' } });
    const results = await Promise.allSettled(
      Array.from({ length: 8 }, () => spend(u.id, '10000.00'))
    );
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(5);
  });

  it('does not limit staff adjustments', async () => {
    const u = await user({ tier: 0, money: { AVAILABLE: '200000.00' } });
    await expect(spend(u.id, '100000.00', 'ADJUSTMENT')).resolves.toBeTruthy();
  });

  it('limits funding by the same tier numbers, counting only deposits that succeeded today', async () => {
    const u = await user({ tier: 0 });
    await prisma.transaction.create({
      data: {
        userId: u.id,
        reference: `WLT-T-${key().slice(0, 8)}`,
        direction: 'CREDIT',
        category: 'DEPOSIT',
        status: 'SUCCESS',
        amountNgn: D('40000.00'),
        settledAt: new Date(),
      },
    });
    await prisma.transaction.create({
      data: {
        userId: u.id,
        reference: `WLT-T-${key().slice(0, 8)}`,
        direction: 'CREDIT',
        category: 'DEPOSIT',
        status: 'PENDING',
        amountNgn: D('40000.00'),
      },
    });
    await prisma.transaction.create({
      data: {
        userId: u.id,
        reference: `WLT-T-${key().slice(0, 8)}`,
        direction: 'CREDIT',
        category: 'DEPOSIT',
        status: 'SUCCESS',
        amountNgn: D('40000.00'),
        settledAt: new Date(Date.now() - 3 * 86_400_000),
      },
    });
    expect(
      (await prisma.$transaction((db) => fundedToday(db, u.id))).toFixed(2)
    ).toBe('40000.00');
    await expect(
      prisma.$transaction((db) =>
        assertFundingAllowed(db, u.id, 0, D('10000.00'))
      )
    ).resolves.toBeUndefined();
    await expect(
      prisma.$transaction((db) =>
        assertFundingAllowed(db, u.id, 0, D('10000.01'))
      )
    ).rejects.toMatchObject({ code: 'LIMIT_EXCEEDED' });
  });
});
