import { afterAll, expect, it, vi } from 'vitest';
import { deleteUsers } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import { balances, D, expectLedgerIntact, key, makeUser } from './kit';
import { presentTransaction } from '../wallet.presenter';
import {} from '../wallet.refund';
import {
  creditNow,
  debitNow,
  openCredit,
  reserveDebit,
} from '../wallet.service';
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

afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('openCredit and creditNow', () => {
  it('moves no money until the credit succeeds, then credits amount minus fee', async () => {
    const u = await user({});
    const t = await openCredit({
      userId: u.id,
      category: 'GIFTCARD',
      amount: D('5000.00'),
      fee: D('100.00'),
      idempotencyKey: key(),
    });
    expect(t).toMatchObject({ status: 'PENDING', direction: 'CREDIT' });
    expect((await balances(u.id)).available).toBe('0.00');
    const done = await settleTransaction(t.id, { status: 'success' });
    expect(done.status).toBe('SUCCESS');
    expect((await balances(u.id)).available).toBe('4900.00');
    await expectLedgerIntact();
  });

  it('a failed credit moves nothing', async () => {
    const u = await user({});
    const t = await openCredit({
      userId: u.id,
      category: 'GIFTCARD',
      amount: D('5000.00'),
    });
    await settleTransaction(t.id, { status: 'failed', reason: 'card invalid' });
    expect(await balances(u.id)).toMatchObject({
      available: '0.00',
      locked: '0.00',
    });
  });

  it('does not pay a vendor credit into the wallet of a deleted account, and holds it for review', async () => {
    const u = await user({});
    const t = await openCredit({
      userId: u.id,
      category: 'GIFTCARD',
      amount: D('5000.00'),
      idempotencyKey: key(),
    });
    await prisma.user.update({
      where: { id: u.id },
      data: { deletedAt: new Date() },
    });
    const held = await settleTransaction(t.id, { status: 'success' });
    expect(held).toMatchObject({ status: 'PENDING', needsReview: true });
    expect(held.reviewReason).toMatch(/account was deleted/);
    expect((await balances(u.id)).available).toBe('0.00');
    await expectLedgerIntact();
  });

  it('refuses a fee that leaves nothing to credit', async () => {
    const u = await user({});
    await expect(
      openCredit({
        userId: u.id,
        category: 'GIFTCARD',
        amount: D('50.00'),
        fee: D('50.00'),
      })
    ).rejects.toMatchObject({ code: 'INTERNAL_ERROR' });
  });

  it('creditNow puts money in the chosen bucket once per key', async () => {
    const u = await user({});
    const k = key();
    const a = await creditNow({
      userId: u.id,
      category: 'ADJUSTMENT',
      amount: D('250.00'),
      bucket: 'RESTRICTED',
      idempotencyKey: k,
    });
    const b = await creditNow({
      userId: u.id,
      category: 'ADJUSTMENT',
      amount: D('250.00'),
      bucket: 'RESTRICTED',
      idempotencyKey: k,
    });
    expect(b.id).toBe(a.id);
    expect(await balances(u.id)).toMatchObject({
      restricted: '250.00',
      available: '0.00',
    });
    await expectLedgerIntact();
  });

  it('debitNow takes money in one step and keeps the order of buckets', async () => {
    const u = await user({
      money: { RESTRICTED: '100.00', AVAILABLE: '100.00' },
    });
    const t = await debitNow({
      userId: u.id,
      category: 'BILLS',
      amount: D('150.00'),
      idempotencyKey: key(),
    });
    expect(t.status).toBe('SUCCESS');
    expect(await balances(u.id)).toMatchObject({
      restricted: '0.00',
      available: '50.00',
      locked: '0.00',
    });
    await expect(
      debitNow({ userId: u.id, category: 'BILLS', amount: D('60.00') })
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_FUNDS' });
    await expectLedgerIntact();
  });
});

describeIntegration('cost and profit (D-25, D-26)', () => {
  it('derives the margin of a purchase from amount + fee - cost, and stores the snapshot', async () => {
    const u = await user({ money: { AVAILABLE: '5000.00' } });
    const t = await reserveDebit({
      userId: u.id,
      category: 'BILLS',
      amount: D('1000.00'),
      fee: D('50.00'),
      cost: D('970.00'),
      pricingSnapshot: { discountRate: '0.03' },
      idempotencyKey: key(),
    });
    expect(t.profitSpreadNgn.toFixed(2)).toBe('80.00');
    expect(t.costNgn.toFixed(2)).toBe('970.00');
    expect(t.pricingSnapshot).toEqual({ discountRate: '0.03' });
  });

  it('takes the real cost from the success outcome and recomputes the margin', async () => {
    const u = await user({ money: { AVAILABLE: '5000.00' } });
    const t = await reserveDebit({
      userId: u.id,
      category: 'BILLS',
      amount: D('1000.00'),
      fee: D('50.00'),
      cost: D('970.00'),
      idempotencyKey: key(),
    });
    const done = await settleTransaction(t.id, {
      status: 'success',
      costNgn: D('965.00'),
    });
    expect(done.costNgn.toFixed(2)).toBe('965.00');
    expect(done.profitSpreadNgn.toFixed(2)).toBe('85.00');
  });

  it('keeps the margin a module set for a sale it priced itself', async () => {
    const u = await user({});
    const t = await openCredit({
      userId: u.id,
      category: 'GIFTCARD',
      amount: D('10000.00'),
      profitSpread: D('700.00'),
    });
    const done = await settleTransaction(t.id, {
      status: 'success',
      costNgn: D('9300.00'),
    });
    expect(done.profitSpreadNgn.toFixed(2)).toBe('700.00');
  });

  it('shows the user what they were charged, never the cost, margin or vendor wording', async () => {
    const u = await user({ money: { AVAILABLE: '5000.00' } });
    const t = await reserveDebit({
      userId: u.id,
      category: 'BILLS',
      amount: D('1000.00'),
      fee: D('50.00'),
      cost: D('970.00'),
      idempotencyKey: key(),
    });
    const failed = await settleTransaction(t.id, {
      status: 'failed',
      reason: 'Vendor float is empty',
    });
    const view = presentTransaction(failed);
    expect(view).toMatchObject({
      amountNgn: '1000.00',
      feeNgn: '50.00',
      chargedNgn: '1050.00',
      status: 'FAILED',
    });
    const text = JSON.stringify(view);
    for (const secret of [
      'costNgn',
      'profitSpread',
      'pricingSnapshot',
      'providerRef',
      'Vendor float',
    ])
      expect(text).not.toContain(secret);
    const admin = presentTransaction(failed, { admin: true });
    expect(admin).toMatchObject({
      costNgn: '970.00',
      failureReason: 'Vendor float is empty',
    });
  });
});
