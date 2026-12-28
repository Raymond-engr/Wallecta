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

describeIntegration('wallet routes: withdraw', () => {
  const body = { amount: '5000.00', ...bank };

  it('runs the standard chain: Tier 1, then PIN, then a key', async () => {
    const t0 = await as({ tier: 0, money: { AVAILABLE: '9000.00' } });
    expect((await t0.post('/wallet/withdraw', body)).body.error.code).toBe(
      'KYC_TIER_REQUIRED'
    );
    const u = await as({ money: { AVAILABLE: '9000.00' } });
    expect(
      (await u.post('/wallet/withdraw', body, { pin: null })).body.error.code
    ).toBe('PIN_REQUIRED');
    expect(
      (await u.post('/wallet/withdraw', body, { pin: '0000' })).body.error.code
    ).toBe('INVALID_PIN');
    expect(
      (await u.post('/wallet/withdraw', body, { key: null })).body.error.code
    ).toBe('IDEMPOTENCY_KEY_REQUIRED');
    // A transaction PIN is 4 digits: the old 6-digit length is refused before it can cost a try.
    expect(
      (await u.post('/wallet/withdraw', body, { pin: '123456' })).body.error
        .code
    ).toBe('VALIDATION_ERROR');
    expect(
      (
        await u.post(
          '/wallet/p2p',
          { to: '@x', amount: '10.00' },
          { pin: '123456' }
        )
      ).body.error.code
    ).toBe('VALIDATION_ERROR');
    expect((await balances(u.user.id)).locked).toBe('0.00');
  });

  it('pays out, answers once per key, and names the account Paystack resolved, not what the client sent', async () => {
    const u = await as({ money: { AVAILABLE: '9000.00' } });
    const k = key();
    const res = await u.post(
      '/wallet/withdraw',
      { ...body, accountName: 'SOMEONE ELSE' },
      { key: k }
    );
    expect(res.status).toBe(200); // the fake paid at once, so it is final
    expect(res.body.data).toMatchObject({
      status: 'SUCCESS',
      amountNgn: '5000.00',
      feeNgn: '50.00',
      chargedNgn: '5050.00',
      category: 'WITHDRAWAL',
    });
    expect(res.body.data.metadata).toMatchObject({
      accountName: 'FAKE ACCOUNT HOLDER',
      accountLast4: '6789',
    });
    await u.post('/wallet/withdraw', body, { key: k });
    expect(
      fakePayments.control.calls.filter((c) => c.method === 'transfer')
    ).toHaveLength(1);
    expect((await balances(u.user.id)).available).toBe('3950.00');
  });

  it('answers 202 while the payout is not final', async () => {
    const u = await as({ money: { AVAILABLE: '9000.00' } });
    fakePayments.control.queueNext('success', 'success', 'pending'); // resolve, recipient, transfer
    const res = await u.post('/wallet/withdraw', body);
    expect(res.status).toBe(202);
    expect(res.body.data.status).toBe('PROCESSING');
  });

  it('above NGN 50,000 asks for the emailed code: missing, wrong, then right, and a retry never needs a second code', async () => {
    const u = await as({ money: { AVAILABLE: '200000.00' } });
    const big = { amount: '60000.00', ...bank };
    const missing = await u.post('/wallet/withdraw', big);
    expect(missing.status).toBe(403);
    expect(missing.body.error).toMatchObject({ code: 'OTP_REQUIRED' });

    expect(
      (await u.post('/wallet/withdraw/otp', {}, { pin: null, key: null }))
        .status
    ).toBe(200);
    // The code goes out only in the OTP email, made from the shared template.
    expect(fakeEmail.last()?.subject).toBe('Confirm your Wallecta withdrawal');
    const code = /\b(\d{6})\b/.exec(fakeEmail.last()?.text ?? '')?.[1] ?? '';
    expect(code).toHaveLength(6);
    expect(
      (
        await u.post('/wallet/withdraw', big, {
          otp: code === '000000' ? '111111' : '000000',
        })
      ).body.error.code
    ).toBe('OTP_INVALID');

    const k = key();
    const ok = await u.post('/wallet/withdraw', big, { key: k, otp: code });
    expect(ok.body.data.status).toBe('SUCCESS');
    // A retry of the same key finds its own transaction; the code is spent and is not asked for again.
    const retry = await u.post('/wallet/withdraw', big, { key: k });
    expect(retry.status).toBe(200);
    expect(
      fakePayments.control.calls.filter((c) => c.method === 'transfer')
    ).toHaveLength(1);
  });

  it('does not ask for a code at or below NGN 50,000', async () => {
    const u = await as({ money: { AVAILABLE: '200000.00' } });
    expect(
      (await u.post('/wallet/withdraw', { amount: '50000.00', ...bank })).body
        .data.status
    ).toBe('SUCCESS');
  });
});

describeIntegration('wallet routes: P2P', () => {
  it('sends to a username, shows the counterparty, and replays safely', async () => {
    const me = await as({ money: { AVAILABLE: '1000.00' } });
    const friend = await makeUser();
    users.byHandle.set('@ada', {
      id: friend.id,
      username: 'ada',
      firstName: 'Ada',
      lastName: 'Lovelace',
    });
    const k = key();
    const res = await me.post(
      '/wallet/p2p',
      { to: '@ada', amount: '300.00', note: 'lunch' },
      { key: k }
    );
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      category: 'P2P',
      direction: 'DEBIT',
      status: 'SUCCESS',
      counterparty: { username: 'ada', name: 'Ada Lovelace' },
      metadata: { note: 'lunch' },
    });
    await me.post(
      '/wallet/p2p',
      { to: '@ada', amount: '300.00', note: 'lunch' },
      { key: k }
    );
    expect((await balances(me.user.id)).available).toBe('700.00');
    expect((await balances(friend.id)).available).toBe('300.00');
    const history = await me.get('/wallet/transactions?category=P2P');
    // History is read from the database, so it shows the friend's real profile.
    expect(history.body.data[0].counterparty).toEqual({
      username: friend.username,
      name: `${friend.firstName} ${friend.lastName}`.trim(),
    });
  });

  it('needs Tier 1 and a PIN, finds the recipient, and refuses yourself', async () => {
    const t0 = await as({ tier: 0, money: { AVAILABLE: '1000.00' } });
    expect(
      (await t0.post('/wallet/p2p', { to: '@x', amount: '10.00' })).body.error
        .code
    ).toBe('KYC_TIER_REQUIRED');
    const me = await as({ money: { AVAILABLE: '1000.00' } });
    expect(
      (
        await me.post(
          '/wallet/p2p',
          { to: '@x', amount: '10.00' },
          { pin: null }
        )
      ).body.error.code
    ).toBe('PIN_REQUIRED');
    expect(
      (await me.post('/wallet/p2p', { to: '@nobody', amount: '10.00' })).status
    ).toBe(404);
    users.byHandle.set('@me', {
      id: me.user.id,
      username: 'me',
      firstName: 'Me',
      lastName: 'Me',
    });
    expect(
      (await me.post('/wallet/p2p', { to: '@me', amount: '10.00' })).body.error
        .code
    ).toBe('VALIDATION_ERROR');
  });
});
