import request from 'supertest';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { createApp } from '../../../app';
import { signIn, truncateAll } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import { fakeEmail } from '../../../providers/email';
import { fakePayments } from '../../../providers/payments';
import { balances, key, makeUser } from './kit';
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

describeIntegration('wallet routes: reading', () => {
  it('needs a signed-in user', async () => {
    for (const path of ['/wallet', '/wallet/transactions', '/wallet/banks']) {
      expect((await request(app).get(`/api/v1${path}`)).status).toBe(401);
    }
  });

  it('shows balances as strings with what can be withdrawn and spent', async () => {
    const u = await as({
      money: { AVAILABLE: '1000.00', RESTRICTED: '250.00', BONUS: '40.00' },
    });
    const res = await u.get('/wallet');
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      available: '1000.00',
      restricted: '250.00',
      bonus: '40.00',
      locked: '0.00',
      currency: 'NGN',
      withdrawable: '1000.00',
      spendable: '1250.00',
    });
  });

  it('lists only my transactions, with a filter and paging, and hides cost and margin', async () => {
    const me = await as({ money: { AVAILABLE: '1000.00' } });
    const other = await as({ money: { AVAILABLE: '1000.00' } });
    const res = await me.get(
      '/wallet/transactions?category=ADJUSTMENT&limit=5'
    );
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 5, total: 1 });
    expect(JSON.stringify(res.body)).not.toMatch(
      /costNgn|profitSpread|providerRef|pricingSnapshot/
    );
    expect((await me.get('/wallet/transactions?status=NOPE')).status).toBe(400);
    const theirs = (await other.get('/wallet/transactions')).body.data[0].id;
    expect((await me.get(`/wallet/transactions/${theirs}`)).status).toBe(404); // not another user's
    expect((await me.get('/wallet/transactions/not-a-uuid')).status).toBe(400);
  });

  it('lists banks and resolves an account name', async () => {
    const u = await as();
    expect((await u.get('/wallet/banks')).body.data).toEqual([
      { name: 'Fake Bank', code: '999' },
    ]);
    const res = await u.post('/wallet/resolve-account', bank, {
      pin: null,
      key: null,
    });
    expect(res.body.data).toEqual({
      accountName: 'FAKE ACCOUNT HOLDER',
      accountNumber: '0123456789',
    });
    expect(
      (
        await u.post(
          '/wallet/resolve-account',
          { bankCode: '999', accountNumber: '12' },
          { pin: null, key: null }
        )
      ).status
    ).toBe(400);
    fakePayments.control.queueNext('rejected');
    expect(
      (await u.post('/wallet/resolve-account', bank, { pin: null, key: null }))
        .status
    ).toBe(422);
  });
});

describeIntegration('wallet routes: funding', () => {
  it('starts a checkout (201), replays the same answer for the same key, and verifies the deposit', async () => {
    const u = await as();
    const k = key();
    const first = await u.post(
      '/wallet/fund/initialize',
      { amount: '5000.00' },
      { pin: null, key: k }
    );
    expect(first.status).toBe(201);
    expect(first.body.data).toMatchObject({
      amountNgn: '5000.00',
      estimatedFeeNgn: '75.00',
      authorizationUrl: expect.stringContaining('https://checkout.fake.test/'),
    });
    const again = await u.post(
      '/wallet/fund/initialize',
      { amount: '5000.00' },
      { pin: null, key: k }
    );
    expect(again.headers['idempotent-replayed']).toBe('true');
    expect(again.body.data.reference).toBe(first.body.data.reference);

    fakePayments.setPayment(first.body.data.reference, { channel: 'card' });
    const verified = await u.get(
      `/wallet/fund/verify?reference=${first.body.data.reference}`
    );
    expect(verified.body.data).toMatchObject({
      status: 'SUCCESS',
      amountNgn: '5000.00',
      feeNgn: '75.00',
      creditedNgn: '4925.00',
    });
    expect((await balances(u.user.id)).restricted).toBe('4925.00');
    expect((await u.get('/wallet/fund/verify?reference=WLT-NOPE')).status).toBe(
      404
    );
  });

  it('needs an Idempotency-Key and a valid amount, and refuses a callback address that is not ours', async () => {
    const u = await as();
    expect(
      (
        await u.post(
          '/wallet/fund/initialize',
          { amount: '5000.00' },
          { pin: null, key: null }
        )
      ).status
    ).toBe(400);
    expect(
      (await u.post('/wallet/fund/initialize', { amount: '-5' }, { pin: null }))
        .status
    ).toBe(400);
    const res = await u.post(
      '/wallet/fund/initialize',
      { amount: '5000.00', callbackUrl: 'https://evil.example/steal' },
      { pin: null }
    );
    expect(res.status).toBe(400);
  });

  it('gives a Tier 1 user a dedicated account and refuses Tier 0', async () => {
    const t0 = await as({ tier: 0 });
    expect(
      (await t0.post('/wallet/virtual-account', {}, { pin: null, key: null }))
        .body.error.code
    ).toBe('KYC_TIER_REQUIRED');
    const u = await as();
    expect((await u.get('/wallet/virtual-account')).status).toBe(404);
    const made = await u.post(
      '/wallet/virtual-account',
      {},
      { pin: null, key: null }
    );
    expect(made.body.data).toMatchObject({
      bankName: 'Fake Bank',
      accountName: 'Ada Obi',
    });
    expect(
      (await u.get('/wallet/virtual-account')).body.data.accountNumber
    ).toBe(made.body.data.accountNumber);
  });
});
