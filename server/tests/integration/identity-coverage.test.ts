import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import type * as Queues from '../../src/queues';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis, redis } from '../../src/config/redis';
import { closeQueues } from '../../src/queues';
import { fakeEmail } from '../../src/providers';
import { createUser, deleteUsers, signIn } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import {
  call,
  dataOf,
  errorCode,
  freshIp,
  lastCode,
  PASSWORD,
  refreshCookie,
} from '../helpers/identity';

vi.mock('../../src/modules/wallet', () => ({
  walletModule: { name: 'wallet', routes: [] },
  createWallet: vi.fn().mockResolvedValue(undefined),
  getBalances: vi.fn(),
}));
vi.mock('../../src/modules/notifications', () => ({
  notificationsModule: { name: 'notifications', routes: [] },
  NOTIFICATION_TYPES: {},
  registerPushToken: vi.fn(),
  deactivatePushToken: vi.fn(),
}));
vi.mock('../../src/queues', async (importOriginal) => ({
  ...(await importOriginal<typeof Queues>()),
  enqueueNotification: vi.fn().mockResolvedValue(undefined),
}));

beforeEach(() => {
  fakeEmail.outbox.length = 0;
});

afterAll(async () => {
  await deleteUsers(['x']);
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

type Method = 'get' | 'post' | 'patch' | 'delete';

// Every route that needs a signed-in person.
const SIGNED_IN: [Method, string][] = [
  ['post', '/auth/pin'],
  ['patch', '/auth/pin'],
  ['post', '/auth/pin/otp'],
  ['get', '/users/me'],
  ['patch', '/users/me'],
  ['get', '/users/lookup?query=@someone'],
  ['post', '/users/push-token'],
  ['delete', '/users/push-token'],
  ['get', '/users/beneficiaries'],
  ['post', '/users/beneficiaries'],
  ['patch', '/users/beneficiaries/00000000-0000-4000-8000-000000000000'],
  ['delete', '/users/beneficiaries/00000000-0000-4000-8000-000000000000'],
  ['delete', '/account'],
];

describeIntegration('every protected route', () => {
  it.each(SIGNED_IN)(
    '%s %s answers 401 with no session',
    async (method, path) => {
      const res = await call(method, path).send({});
      expect(res.status).toBe(401);
      expect(errorCode(res)).toBe('UNAUTHORIZED');
    }
  );

  it('answers 401 for a token whose session is gone', async () => {
    const user = await createUser();
    const { token, sessionId } = await signIn(user);
    await redis.del(`session:${sessionId}`);
    expect((await call('get', '/users/me', { token })).status).toBe(401);
  });
});

// Routes with a bucket per address. The limiter runs before validation, so an empty body is
// enough to spend it: the first `limit` answers are 400, the next is 429 with Retry-After.
const BY_IP: [Method, string, number][] = [
  ['post', '/auth/register', 10],
  ['post', '/auth/verify-email', 10],
  ['post', '/auth/resend-otp', 10],
  ['post', '/auth/forgot-password', 10],
  ['post', '/auth/reset-password', 10],
  ['post', '/auth/logout', 30],
  ['post', '/account/deletion-request', 5],
  ['post', '/account/deletion-confirm', 10],
];

describeIntegration('rate limits answer 429, never 401', () => {
  it.each(BY_IP)(
    '%s %s after %i tries from one address',
    async (method, path, limit) => {
      const ip = freshIp();
      for (let i = 0; i < limit; i += 1) {
        const res = await call(method, path, { ip }).send({});
        expect(res.status).not.toBe(429);
      }
      const res = await call(method, path, { ip }).send({});
      expect(res.status).toBe(429);
      expect(errorCode(res)).toBe('RATE_LIMITED');
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
    }
  );

  const BY_USER: [Method, string, number][] = [
    ['post', '/auth/pin', 10],
    ['patch', '/users/me', 20],
    ['post', '/users/push-token', 20],
    ['delete', '/account', 5],
  ];

  it.each(BY_USER)(
    '%s %s after %i tries from one person',
    async (method, path, limit) => {
      const user = await createUser();
      const { token } = await signIn(user);
      for (let i = 0; i < limit; i += 1)
        expect((await call(method, path, { token }).send({})).status).not.toBe(
          429
        );
      const res = await call(method, path, { token }).send({});
      expect(res.status).toBe(429);
      expect(errorCode(res)).toBe('RATE_LIMITED');
    }
  );

  it('is per person: another signed-in user is not held up by the first one’s spent bucket', async () => {
    const [a, b] = [await createUser(), await createUser()];
    const first = (await signIn(a)).token;
    const second = (await signIn(b)).token;
    for (let i = 0; i < 21; i += 1)
      await call('patch', '/users/me', { token: first }).send({});
    expect(
      (await call('patch', '/users/me', { token: first }).send({})).status
    ).toBe(429);
    expect(
      (await call('patch', '/users/me', { token: second }).send({})).status
    ).not.toBe(429);
  });
});

describeIntegration('the whole journey against the wallet stub', () => {
  it('registers, verifies, sets a PIN, reads the profile, refreshes and signs out', async () => {
    const device = 'journey-device-0001';
    const email = `journey-${Date.now()}@example.test`;
    const register = await call('post', '/auth/register').send({
      firstName: 'Tolu',
      lastName: 'Adebayo',
      username: `tolu${Date.now().toString(36)}`.slice(0, 20),
      phone: `+23481${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`,
      email,
      password: PASSWORD,
    });
    expect(register.status).toBe(201);

    // Not signed in until the email is verified.
    const early = await call('post', '/auth/login', {
      headers: { 'x-device-id': device },
    }).send({
      email,
      password: PASSWORD,
    });
    expect(errorCode(early)).toBe('EMAIL_NOT_VERIFIED');

    // The failed login fell inside the 60 s cooldown, so the signup code is still the newest one.
    const ok = await call('post', '/auth/verify-email', {
      headers: { 'x-device-id': device },
    }).send({ email, otp: lastCode() });
    expect(ok.status).toBe(200);
    const access = dataOf<{ accessToken: string }>(ok).accessToken;

    expect(
      (
        await call('post', '/auth/pin', { token: access }).send({
          pin: '482916',
        })
      ).status
    ).toBe(201);
    const profile = dataOf<{ hasPin: boolean; email: string }>(
      await call('get', '/users/me', { token: access })
    );
    expect(profile).toMatchObject({ email, hasPin: true });

    const refreshed = await call('post', '/auth/refresh', {
      headers: { Cookie: `wallecta_refresh=${refreshCookie(ok)!}` },
    }).send({});
    expect(refreshed.status).toBe(200);
    const next = dataOf<{ accessToken: string }>(refreshed).accessToken;
    expect(
      (await call('post', '/auth/logout', { token: next }).send({})).status
    ).toBe(200);
    expect((await call('get', '/users/me', { token: next })).status).toBe(401);
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { email } }))
        .emailVerifiedAt
    ).not.toBeNull();
  });
});
