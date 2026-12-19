import { afterAll, describe, expect, it, vi } from 'vitest';
import { deleteUsers } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import { balances, D, expectLedgerIntact, key, makeUser } from './kit';
import { referralAmount } from '../wallet.referral';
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
const bill = (userId: string, profit: string) =>
  reserveDebit({
    userId,
    category: 'BILLS',
    amount: D('1000.00'),
    profitSpread: D(profit),
    idempotencyKey: key(),
  });

afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describe('referralAmount', () => {
  it('rounds down to the kobo and never goes negative', () => {
    expect(referralAmount(D('33.33'), D('0.2')).toFixed(2)).toBe('6.66');
    expect(referralAmount(D('0.04'), D('0.2')).toFixed(2)).toBe('0.00');
    expect(referralAmount(D('-100'), D('0.2')).toFixed(2)).toBe('0.00');
  });
});

describeIntegration('referral bonus', () => {
  it('credits the referrer 20% of the margin as spend-only bonus, once', async () => {
    const referrer = await user({});
    const payer = await user({
      referredById: referrer.id,
      money: { AVAILABLE: '5000.00' },
    });
    const t = await bill(payer.id, '80.00');
    await Promise.all([
      settleTransaction(t.id, { status: 'success' }),
      settleTransaction(t.id, { status: 'success' }),
    ]);
    await settleTransaction(t.id, { status: 'success' });
    expect(await balances(referrer.id)).toMatchObject({
      bonus: '16.00',
      available: '0.00',
    });
    const bonus = await prisma.transaction.findMany({
      where: { userId: referrer.id, category: 'REFERRAL' },
    });
    expect(bonus).toHaveLength(1);
    expect(bonus[0]).toMatchObject({
      idempotencyKey: `referral:${t.id}`,
      status: 'SUCCESS',
    });
    await expectLedgerIntact();
  });

  it('pays nothing when the margin is zero or negative, or the purchase fails', async () => {
    const referrer = await user({});
    const payer = await user({
      referredById: referrer.id,
      money: { AVAILABLE: '5000.00' },
    });
    await settleTransaction((await bill(payer.id, '0.00')).id, {
      status: 'success',
    });
    await settleTransaction((await bill(payer.id, '-5.00')).id, {
      status: 'success',
    });
    await settleTransaction((await bill(payer.id, '80.00')).id, {
      status: 'failed',
      reason: 'no',
    });
    expect((await balances(referrer.id)).bonus).toBe('0.00');
  });

  it('skips a suspended, deleted or sandbox referrer', async () => {
    for (const flags of [
      { suspended: true },
      { deleted: true },
      { sandbox: true },
    ]) {
      const referrer = await user(flags);
      const payer = await user({
        referredById: referrer.id,
        money: { AVAILABLE: '5000.00' },
      });
      await settleTransaction((await bill(payer.id, '80.00')).id, {
        status: 'success',
      });
      expect((await balances(referrer.id)).bonus).toBe('0.00');
    }
  });

  it('only margin-earning categories earn a bonus', async () => {
    const referrer = await user({});
    const payer = await user({
      referredById: referrer.id,
      money: { AVAILABLE: '5000.00' },
    });
    const t = await reserveDebit({
      userId: payer.id,
      category: 'CARD',
      amount: D('1000.00'),
      profitSpread: D('80.00'),
      idempotencyKey: key(),
    });
    await settleTransaction(t.id, { status: 'success' });
    expect((await balances(referrer.id)).bonus).toBe('0.00');
  });

  it('uses the margin recomputed from the real cost', async () => {
    const referrer = await user({});
    const payer = await user({
      referredById: referrer.id,
      money: { AVAILABLE: '5000.00' },
    });
    const t = await reserveDebit({
      userId: payer.id,
      category: 'BILLS',
      amount: D('1000.00'),
      fee: D('50.00'),
      cost: D('970.00'),
      idempotencyKey: key(),
    });
    await settleTransaction(t.id, { status: 'success', costNgn: D('950.00') });
    expect((await balances(referrer.id)).bonus).toBe('20.00'); // margin 100 x 20%
  });

  it('does not deadlock when the payer and the referrer settle at the same time', async () => {
    const referrer = await user({ money: { AVAILABLE: '5000.00' } });
    const payer = await user({
      referredById: referrer.id,
      money: { AVAILABLE: '5000.00' },
    });
    const mine = await bill(payer.id, '80.00');
    const theirs = await bill(referrer.id, '80.00');
    await Promise.all([
      settleTransaction(mine.id, { status: 'success' }),
      settleTransaction(theirs.id, { status: 'success' }),
    ]);
    await expectLedgerIntact();
  });
});
