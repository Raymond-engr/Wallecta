import { randomBytes } from 'node:crypto';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import { closeQueues } from '../../src/queues';
import { createWallet } from '../../src/modules/wallet';
import { fakeEmail } from '../../src/providers';
import { deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import {
  call,
  clearOtpCooldown,
  dataOf,
  errorCode,
  freshIp,
  lastCode,
  loginAs,
  makeUser,
  newDeviceId,
  PASSWORD,
  setCookies,
  sentTo,
} from '../helpers/identity';

// The wallet module is a stub until it merges (CONTRACTS section 8): the spy stands in for it.
vi.mock('../../src/modules/wallet', () => ({
  walletModule: { name: 'wallet', routes: [] },
  createWallet: vi.fn().mockResolvedValue(undefined),
}));

const tag = randomBytes(3).toString('hex');
const form = (over: Record<string, unknown> = {}) => ({
  firstName: 'Ada',
  lastName: 'Obi',
  username: `ada${tag}${randomBytes(2).toString('hex')}`,
  phone: `+23480${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`,
  email: `ada-${tag}-${randomBytes(3).toString('hex')}@example.test`,
  password: PASSWORD,
  ...over,
});

beforeEach(() => {
  fakeEmail.outbox.length = 0;
  vi.mocked(createWallet).mockClear();
});

afterAll(async () => {
  await deleteUsers(['x']);
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('POST /auth/login', () => {
  it('signs in from a known device with the right password', async () => {
    const user = await makeUser();
    const { res } = await loginAs(user);
    expect(res.status).toBe(200);
    expect(dataOf<{ expiresIn: number; tokenType: string }>(res)).toMatchObject(
      {
        tokenType: 'Bearer',
        expiresIn: 900,
      }
    );
    const cookie = setCookies(res).find((c) =>
      c.startsWith('wallecta_refresh=')
    )!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Path=\/api\/v1\/auth/);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it('gives a wrong password and an unknown email the same answer', async () => {
    const user = await makeUser();
    const wrong = await call('post', '/auth/login').send({
      email: user.email,
      password: 'nope-nope',
    });
    const ghost = await call('post', '/auth/login').send({
      email: 'ghost@example.test',
      password: 'nope-nope',
    });
    expect(wrong.status).toBe(401);
    expect(errorCode(wrong)).toBe('UNAUTHORIZED');
    expect(ghost.body).toEqual(wrong.body);
  });

  it('does not reveal a suspension or an unverified email until the password is right', async () => {
    const suspended = await makeUser({ isSuspended: true });
    const wrongPw = await call('post', '/auth/login').send({
      email: suspended.email,
      password: 'nope-nope',
    });
    expect(errorCode(wrongPw)).toBe('UNAUTHORIZED');
    const rightPw = await call('post', '/auth/login', {
      headers: { 'x-device-id': newDeviceId() },
    }).send({ email: suspended.email, password: PASSWORD });
    expect(rightPw.status).toBe(403);
    expect(errorCode(rightPw)).toBe('ACCOUNT_SUSPENDED');
  });

  it('asks an unverified account to verify, and sends a fresh code', async () => {
    const body = form();
    await call('post', '/auth/register').send(body);
    const user = await prisma.user.findUniqueOrThrow({
      where: { email: body.email },
    });
    await clearOtpCooldown(user.id, 'VERIFY_EMAIL');
    fakeEmail.outbox.length = 0;
    const res = await call('post', '/auth/login', {
      headers: { 'x-device-id': newDeviceId() },
    }).send({ email: body.email, password: body.password });
    expect(res.status).toBe(403);
    expect(errorCode(res)).toBe('EMAIL_NOT_VERIFIED');
    expect(sentTo(body.email)).toHaveLength(1);
  });

  it('needs an emailed code on a device it has not seen, then remembers it', async () => {
    const user = await makeUser();
    const device = newDeviceId();
    const headers = { 'x-device-id': device };
    const first = await call('post', '/auth/login', { headers }).send({
      email: user.email,
      password: PASSWORD,
    });
    expect(first.status).toBe(403);
    expect(errorCode(first)).toBe('OTP_REQUIRED');
    expect(res403Reason(first)).toBe('NEW_DEVICE');
    expect(JSON.stringify(first.body)).not.toContain(lastCode());
    expect(sentTo(user.email)).toHaveLength(1);

    const wrong = await call('post', '/auth/login', {
      headers: { ...headers, 'x-otp-code': '000000' },
    }).send({ email: user.email, password: PASSWORD });
    expect(errorCode(wrong)).toBe('OTP_INVALID');

    const ok = await call('post', '/auth/login', {
      headers: { ...headers, 'x-otp-code': lastCode() },
    }).send({ email: user.email, password: PASSWORD });
    expect(ok.status).toBe(200);

    const again = await call('post', '/auth/login', { headers }).send({
      email: user.email,
      password: PASSWORD,
    });
    expect(again.status).toBe(200);
  });

  it('a code alone is not enough: the password is still checked first', async () => {
    const user = await makeUser();
    const device = newDeviceId();
    await call('post', '/auth/login', {
      headers: { 'x-device-id': device },
    }).send({
      email: user.email,
      password: PASSWORD,
    });
    const res = await call('post', '/auth/login', {
      headers: { 'x-device-id': device, 'x-otp-code': lastCode() },
    }).send({ email: user.email, password: 'wrong-password' });
    expect(res.status).toBe(401);
  });

  it('requires a device id, and rejects a malformed one', async () => {
    const user = await makeUser();
    const missing = await call('post', '/auth/login').send({
      email: user.email,
      password: PASSWORD,
    });
    expect(missing.status).toBe(400);
    expect(errorCode(missing)).toBe('VALIDATION_ERROR');
    const bad = await call('post', '/auth/login', {
      headers: { 'x-device-id': 'a b' },
    }).send({
      email: user.email,
      password: PASSWORD,
    });
    expect(bad.status).toBe(400);
  });

  it('lets the review account in from any device, with no email code (it has no mailbox we read)', async () => {
    const reviewer = await makeUser({ isReviewSandbox: true });
    const res = await call('post', '/auth/login').send({
      email: reviewer.email,
      password: PASSWORD,
    });
    expect(res.status).toBe(200);
    expect(fakeEmail.outbox).toHaveLength(0);
  });

  it('answers 429, not 401, once a login bucket is spent, and leaves refresh alone', async () => {
    const ip = freshIp();
    const attempt = () =>
      call('post', '/auth/login', { ip }).send({
        email: 'ghost@example.test',
        password: 'nope-nope',
      });
    for (let i = 0; i < 10; i += 1) expect((await attempt()).status).toBe(401);
    const limited = await attempt();
    expect(limited.status).toBe(429);
    expect(errorCode(limited)).toBe('RATE_LIMITED');
    expect(limited.headers['retry-after']).toBeDefined();
    const refresh = await call('post', '/auth/refresh', { ip }).send({});
    expect(refresh.status).toBe(401);
  });
});

function res403Reason(res: { body: unknown }): string {
  return String(
    (res.body as { error: { data?: { reason?: string } } }).error.data?.reason
  );
}
