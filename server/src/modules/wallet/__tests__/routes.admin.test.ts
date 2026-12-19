import request from 'supertest';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { createApp } from '../../../app';
import { signIn, truncateAll } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import { fakeEmail } from '../../../providers/email';
import { fakePayments } from '../../../providers/payments';
import { balances, D, key, makeUser } from './kit';
import { walletModule } from '../index';

vi.mock('../../../config/features', async (importOriginal) => ({
  features: {
    ...(await importOriginal<{ features: Record<string, unknown> }>()).features,
    autoBankPayouts: true,
    dedicatedVirtualAccounts: true,
  },
}));
vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../../../queues', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  enqueueNotification: vi.fn().mockResolvedValue(undefined),
}));
const users = vi.hoisted(() => ({ byHandle: new Map<string, object>() }));
vi.mock('../../users', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  getUserContact: vi.fn((userId: string) =>
    Promise.resolve({
      userId,
      email: `${userId}@example.test`,
      phone: '+2348000000000',
      firstName: 'Ada',
      lastName: 'Obi',
    })
  ),
  findUserByHandle: vi.fn((handle: string) =>
    Promise.resolve(users.byHandle.get(handle) ?? null)
  ),
}));

const app = createApp({ modules: [walletModule] });
const PIN = '1234';
const bank = { bankCode: '999', accountNumber: '0123456789' };

async function as(options: Parameters<typeof makeUser>[0] = {}) {
  const user = await makeUser({ pin: PIN, ...options });
  const { token } = await signIn(user);
  const call = (method: 'get' | 'post', path: string) =>
    request(app)
      [method](`/api/v1${path}`)
      .set('Authorization', `Bearer ${token}`);
  return {
    user,
    get: (path: string) => call('get', path),
    post: (
      path: string,
      body?: object,
      opts: { pin?: string | null; key?: string | null; otp?: string } = {}
    ) => {
      const r = call('post', path).send(body ?? {});
      if (opts.pin !== null) r.set('x-transaction-pin', opts.pin ?? PIN);
      if (opts.key !== null) r.set('Idempotency-Key', opts.key ?? key());
      if (opts.otp) r.set('x-otp-code', opts.otp);
      return r;
    },
  };
}

beforeEach(async () => {
  await truncateAll();
  fakePayments.control.reset();
  fakePayments.checkouts.clear();
  fakePayments.payments.clear();
  users.byHandle.clear();
  fakeEmail.outbox.length = 0;
});
afterAll(async () => {
  await truncateAll();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('wallet admin routes', () => {
  const adminCall = async (
    role: 'FINANCE_OPS' | 'KYC_SUPPORT' | 'USER' = 'FINANCE_OPS'
  ) => {
    const a = await as();
    await prisma.user.update({ where: { id: a.user.id }, data: { role } });
    const { token } = await signIn({ id: a.user.id, role });
    const call = (
      method: 'get' | 'post',
      path: string,
      body?: object,
      k: string | null = key()
    ) => {
      const r = request(app)
        [method](`/api/v1/admin/wallet${path}`)
        .set('Authorization', `Bearer ${token}`)
        .send(body ?? {});
      if (k) r.set('Idempotency-Key', k);
      return r;
    };
    return { id: a.user.id, call };
  };

  it('is for finance staff only', async () => {
    expect(
      (
        await (
          await adminCall('USER')
        ).call('get', '/transactions', undefined, null)
      ).status
    ).toBe(403);
    expect(
      (
        await (
          await adminCall('KYC_SUPPORT')
        ).call('get', '/transactions', undefined, null)
      ).status
    ).toBe(403);
    expect(
      (await (await adminCall()).call('get', '/transactions', undefined, null))
        .status
    ).toBe(200);
  });

  it('credits or debits a wallet with a reason, an audit row, and one effect per key', async () => {
    const admin = await adminCall();
    const u = await as({ money: { AVAILABLE: '1000.00' } });
    const k = key();
    const credit = {
      userId: u.user.id,
      direction: 'CREDIT',
      bucket: 'RESTRICTED',
      amount: '250.00',
      reason: 'Goodwill after outage',
    };
    const res = await admin.call('post', '/adjustments', credit, k);
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      category: 'ADJUSTMENT',
      creditedNgn: '250.00',
      metadata: { reason: 'Goodwill after outage' },
    });
    await admin.call('post', '/adjustments', credit, k);
    expect(await balances(u.user.id)).toMatchObject({
      restricted: '250.00',
      available: '1000.00',
    });
    const audit = await prisma.auditLog.findFirstOrThrow({
      where: { action: 'wallet.adjust.credit' },
    });
    expect(audit).toMatchObject({
      actorId: admin.id,
      reason: 'Goodwill after outage',
    });

    const debit = await admin.call('post', '/adjustments', {
      userId: u.user.id,
      direction: 'DEBIT',
      bucket: 'AVAILABLE',
      amount: '400.00',
      reason: 'Clawback of a duplicate credit',
    });
    expect(debit.status).toBe(201);
    expect((await balances(u.user.id)).available).toBe('600.00');
    const tooMuch = await admin.call('post', '/adjustments', {
      userId: u.user.id,
      direction: 'DEBIT',
      bucket: 'AVAILABLE',
      amount: '9000.00',
      reason: 'Too much',
    });
    expect(tooMuch.body.error.code).toBe('INSUFFICIENT_FUNDS');
    expect(
      (await admin.call('post', '/adjustments', { ...credit, reason: 'x' }))
        .status
    ).toBe(400); // a reason is required
  });

  it('shows staff the cost and margin that users never see, and can find what needs review', async () => {
    const admin = await adminCall();
    const u = await as({ money: { AVAILABLE: '9000.00' } });
    expect(
      (await u.post('/wallet/withdraw', { amount: '5000.00', ...bank })).status
    ).toBe(200);
    const list = await admin.call(
      'get',
      `/transactions?userId=${u.user.id}&category=WITHDRAWAL`,
      undefined,
      null
    );
    expect(list.body.data[0]).toMatchObject({
      costNgn: '10.00',
      profitSpreadNgn: '40.00',
      needsReview: false,
    });
    expect(
      (
        await admin.call(
          'get',
          '/transactions?needsReview=true',
          undefined,
          null
        )
      ).body.data
    ).toEqual([]);
  });

  it('approves or rejects a queued withdrawal, and refunds with a reason', async () => {
    const admin = await adminCall();
    const u = await as({ money: { AVAILABLE: '300000.00' } });
    await u.post('/wallet/withdraw/otp', {}, { pin: null, key: null });
    const otp = /\b(\d{6})\b/.exec(fakeEmail.last()?.text ?? '')?.[1];
    const queued = await u.post(
      '/wallet/withdraw',
      { amount: '250000.00', ...bank },
      { otp }
    ); // over the auto limit
    expect(queued.body.data.status).toBe('PENDING_MANUAL_PAYOUT');
    const id = queued.body.data.id as string;
    expect(
      (await admin.call('post', `/withdrawals/${id}/reject`, { reason: 'x' }))
        .status
    ).toBe(400);
    const rejected = await admin.call('post', `/withdrawals/${id}/reject`, {
      reason: 'Name does not match',
    });
    expect(rejected.body.data).toMatchObject({ status: 'FAILED' });
    expect((await balances(u.user.id)).available).toBe('300000.00');

    const bill = await prisma.transaction.findFirstOrThrow({
      where: { userId: u.user.id, category: 'WITHDRAWAL' },
    });
    const small = await u.post('/wallet/withdraw', {
      amount: '1000.00',
      ...bank,
    });
    const refunded = await admin.call(
      'post',
      `/transactions/${small.body.data.id}/refund`,
      { reason: 'Customer never received it' }
    );
    expect(refunded.body.data.status).toBe('REFUNDED');
    expect((await balances(u.user.id)).available).toBe('300000.00');
    expect(bill.id).toBe(id);
    expect(D(0).toFixed(0)).toBe('0');
  });
});
