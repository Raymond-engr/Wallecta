import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { deleteUsers } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import type {
  Transaction,
  WebhookEvent,
} from '../../../generated/prisma/client';
import { fakePayments } from '../../../providers/payments';
import { balances, D, expectLedgerIntact, key, makeUser } from './kit';
import { creditVerifiedDeposit } from '../wallet.deposit';
import { initializeFunding, verifyDeposit } from '../wallet.funding';
import {} from '../wallet.funding.fees';
import {} from '../wallet.settings';
import { handlePaystackEvent } from '../wallet.webhooks';
import {} from '../wallet.virtual-account';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../../users', () => ({
  getUserContact: vi.fn((userId: string) =>
    Promise.resolve({
      userId,
      email: 'a@b.test',
      phone: '+2348000000000',
      firstName: 'Ada',
      lastName: 'Obi',
    })
  ),
  findUserByHandle: vi.fn(),
}));
vi.mock('../../../queues', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  enqueueNotification: vi.fn().mockResolvedValue(undefined),
}));
import { alertOps } from '../../../common/utils/telegram';

const made: string[] = [];
const user = async (o: Parameters<typeof makeUser>[0]) => {
  const u = await makeUser(o);
  made.push(u.id);
  return u;
};
const event = (type: string, data: object) =>
  ({ id: key(), payload: { event: type, data } }) as unknown as WebhookEvent;
const charge = (reference: string, channel = 'card') =>
  handlePaystackEvent(event('charge.success', { reference, channel }));
const start = async (userId: string, amount: string, k = key()) => {
  const r = await initializeFunding({
    userId,
    email: 'a@b.test',
    amount: D(amount),
    idempotencyKey: k,
  });
  return r.transaction;
};
const reload = (t: Transaction) =>
  prisma.transaction.findUniqueOrThrow({ where: { id: t.id } });

beforeEach(() => {
  fakePayments.control.reset();
  fakePayments.checkouts.clear();
  fakePayments.payments.clear();
  vi.mocked(alertOps).mockClear();
});
afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('funding by checkout', () => {
  it('starts a checkout, and a retry with the same key gets the same link', async () => {
    const u = await user({ money: {} });
    const k = key();
    const a = await initializeFunding({
      userId: u.id,
      email: 'a@b.test',
      amount: D('5000.00'),
      idempotencyKey: k,
    });
    const b = await initializeFunding({
      userId: u.id,
      email: 'a@b.test',
      amount: D('5000.00'),
      idempotencyKey: k,
    });
    expect(b.transaction.id).toBe(a.transaction.id);
    expect(b.authorizationUrl).toBe(a.authorizationUrl);
    expect(a.estimatedFeeNgn.toFixed(2)).toBe('75.00');
    expect(
      fakePayments.control.calls.filter(
        (c) => c.method === 'initializeCheckout'
      )
    ).toHaveLength(1);
    expect(a.transaction).toMatchObject({
      status: 'PENDING',
      category: 'DEPOSIT',
      direction: 'CREDIT',
    });
    expect((await balances(u.id)).restricted).toBe('0.00');
  });

  it('refuses amounts under the minimum, and closes the request when Paystack says no', async () => {
    const u = await user({});
    await expect(start(u.id, '50.00')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    fakePayments.control.queueNext('rejected');
    await expect(start(u.id, '1000.00')).rejects.toMatchObject({
      code: 'PROVIDER_REJECTED',
    });
    const row = await prisma.transaction.findFirstOrThrow({
      where: { userId: u.id, category: 'DEPOSIT' },
    });
    expect(row.status).toBe('FAILED');
  });

  it('refuses a Tier 0 user whose request would pass the daily funding limit', async () => {
    const u = await user({ tier: 0 });
    await expect(start(u.id, '50000.01')).rejects.toMatchObject({
      code: 'LIMIT_EXCEEDED',
    });
    await expect(start(u.id, '50000.00')).resolves.toBeTruthy();
  });

  it('card money is credited spend-only (RESTRICTED) minus the fee, and the gateway fee is the cost', async () => {
    const u = await user({});
    const t = await start(u.id, '10000.00');
    fakePayments.setPayment(t.reference, {
      channel: 'card',
      feeNgn: D('150.00'),
      providerRef: 'PSK-1',
    });
    await charge(t.reference);
    expect(await balances(u.id)).toMatchObject({
      restricted: '9850.00',
      available: '0.00',
    });
    const done = await reload(t);
    expect(done).toMatchObject({ status: 'SUCCESS', providerRef: 'PSK-1' });
    expect(
      [done.feeNgn, done.costNgn, done.profitSpreadNgn].map((d) => d.toFixed(2))
    ).toEqual(['150.00', '150.00', '0.00']);
    expect(done.pricingSnapshot).toMatchObject({
      channel: 'card',
      feeNgn: '150.00',
    });
    await expectLedgerIntact();
  });

  it.each(['bank_transfer', 'ussd', 'bank'])(
    '%s money is credited withdrawable (AVAILABLE)',
    async (channel) => {
      const u = await user({});
      const t = await start(u.id, '10000.00');
      fakePayments.setPayment(t.reference, { channel, feeNgn: D('100.00') });
      await charge(t.reference, channel);
      expect(await balances(u.id)).toMatchObject({
        available: '9850.00',
        restricted: '0.00',
      });
    }
  );

  it('treats an unknown channel as spend-only, the safe side', async () => {
    const u = await user({});
    const t = await start(u.id, '1000.00');
    fakePayments.setPayment(t.reference, { channel: 'apple_pay' });
    await charge(t.reference);
    expect((await balances(u.id)).restricted).toBe('985.00');
  });

  it('credits once however many times the webhook, the verify call and the sweeper run', async () => {
    const u = await user({});
    const t = await start(u.id, '10000.00');
    await Promise.all([
      charge(t.reference),
      charge(t.reference),
      verifyDeposit(t),
      charge(t.reference),
    ]);
    await charge(t.reference);
    expect((await balances(u.id)).restricted).toBe('9850.00');
    expect(
      await prisma.ledgerEntry.count({ where: { transactionId: t.id } })
    ).toBe(1);
    await expectLedgerIntact();
  });

  it('does not credit when the verified amount is not what we asked for, and says so', async () => {
    const u = await user({});
    const t = await start(u.id, '10000.00');
    fakePayments.setPayment(t.reference, { amount: D('100.00') });
    await charge(t.reference);
    expect((await balances(u.id)).restricted).toBe('0.00');
    expect(await reload(t)).toMatchObject({
      status: 'PENDING',
      needsReview: true,
    });
    expect((await reload(t)).reviewReason).toMatch(
      /Paid ₦100.00 but ₦10000.00 was asked for/
    );
    expect(alertOps).toHaveBeenCalled();
  });

  it('does not credit when Paystack answers for a different reference', async () => {
    const u = await user({});
    const t = await start(u.id, '10000.00');
    const verified = await fakePayments.verifyTransaction(t.reference);
    const result = await creditVerifiedDeposit(t, {
      ...verified,
      reference: 'SOMEONE-ELSES-REF',
    });
    expect(result.credited).toBe(false);
    expect(await reload(t)).toMatchObject({
      status: 'PENDING',
      needsReview: true,
    });
    expect((await reload(t)).reviewReason).toMatch(/different reference/);
    expect((await balances(u.id)).restricted).toBe('0.00');
  });

  it('does not credit a payment in another currency', async () => {
    const u = await user({});
    const t = await start(u.id, '10000.00');
    fakePayments.setPayment(t.reference, { currency: 'USD' });
    await charge(t.reference);
    expect(await reload(t)).toMatchObject({
      status: 'PENDING',
      needsReview: true,
    });
  });

  it('trusts what Paystack answers when asked, not the webhook body', async () => {
    const u = await user({});
    const t = await start(u.id, '10000.00');
    fakePayments.setPayment(t.reference, { status: 'abandoned' });
    await charge(t.reference); // the webhook says success; Paystack says abandoned
    expect(await reload(t)).toMatchObject({
      status: 'PENDING',
      needsReview: false,
    });
    expect((await balances(u.id)).restricted).toBe('0.00');
  });

  it('closes a deposit Paystack says failed, and retries a webhook when Paystack cannot be reached', async () => {
    const u = await user({});
    const failed = await start(u.id, '1000.00');
    fakePayments.setPayment(failed.reference, { status: 'failed' });
    await charge(failed.reference);
    expect((await reload(failed)).status).toBe('FAILED');

    const t = await start(u.id, '1000.00');
    fakePayments.control.queueNext('unavailable');
    await expect(charge(t.reference)).rejects.toMatchObject({
      code: 'PROVIDER_UNAVAILABLE',
    });
    expect((await reload(t)).status).toBe('PENDING');
    await charge(t.reference); // the retry
    expect((await reload(t)).status).toBe('SUCCESS');
  });

  it('keeps money over the daily funding limit out of the wallet and flags it for a person', async () => {
    const u = await user({ tier: 0 });
    const a = await start(u.id, '40000.00');
    const b = await start(u.id, '40000.00', key()); // both pass the early check; only one can land
    await charge(a.reference);
    await charge(b.reference);
    expect((await balances(u.id)).restricted).toBe('39400.00');
    expect(await reload(b)).toMatchObject({
      status: 'PENDING',
      needsReview: true,
    });
    expect((await reload(b)).reviewReason).toMatch(/daily funding limit/);
    await expectLedgerIntact();
  });

  it('flags a payment that arrives after the deposit was already closed', async () => {
    const u = await user({});
    const t = await start(u.id, '1000.00');
    await prisma.transaction.update({
      where: { id: t.id },
      data: { status: 'FAILED' },
    });
    await charge(t.reference);
    expect(await reload(t)).toMatchObject({
      status: 'FAILED',
      needsReview: true,
    });
    expect((await balances(u.id)).restricted).toBe('0.00');
  });

  it('does not credit a payment that arrives after the account was deleted, and tells ops', async () => {
    const u = await user({});
    const t = await start(u.id, '10000.00');
    await prisma.user.update({
      where: { id: u.id },
      data: { deletedAt: new Date() },
    });
    await charge(t.reference);
    expect(await reload(t)).toMatchObject({
      status: 'PENDING',
      needsReview: true,
    });
    expect((await reload(t)).reviewReason).toMatch(/account was deleted/);
    expect(await balances(u.id)).toMatchObject({
      restricted: '0.00',
      available: '0.00',
    });
    expect(alertOps).toHaveBeenCalled();
  });

  it('ignores a charge that is not one of ours', async () => {
    expect(await charge('SOMEONE-ELSES-REF')).toBe('ignored');
  });
});
