import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import type * as Queues from '../../src/queues';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import { closeQueues, enqueueNotification } from '../../src/queues';
import { fakeEmail } from '../../src/providers';
import { deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import {
  call,
  clearOtpCooldown,
  dataOf,
  errorCode,
  lastCode,
  loginAs,
  makeUser,
  PASSWORD,
  sentTo,
} from '../helpers/identity';

vi.mock('../../src/queues', async (importOriginal) => ({
  ...(await importOriginal<typeof Queues>()),
  enqueueNotification: vi.fn().mockResolvedValue(undefined),
}));

beforeEach(() => {
  fakeEmail.outbox.length = 0;
  vi.mocked(enqueueNotification).mockClear();
});

afterAll(async () => {
  await deleteUsers(['x']);
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

const me = (token: string) => call('get', '/users/me', { token });
const tokenOf = (res: { body: unknown }) =>
  dataOf<{ accessToken: string }>(res).accessToken;

describeIntegration('transaction PIN', () => {
  const pinOf = (userId: string) =>
    prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { pinHash: true, pinFailedAttempts: true, pinLockedUntil: true },
    });

  async function session() {
    const user = await makeUser();
    const { res } = await loginAs(user);
    return { user, token: tokenOf(res) };
  }

  it('sets the PIN once: 201, then CONFLICT', async () => {
    const { user, token } = await session();
    const first = await call('post', '/auth/pin', { token }).send({
      pin: '482916',
    });
    expect(first.status).toBe(201);
    expect((await pinOf(user.id)).pinHash).toMatch(/^\$argon2id\$/);
    const again = await call('post', '/auth/pin', { token }).send({
      pin: '135790',
    });
    expect(again.status).toBe(409);
    expect(errorCode(again)).toBe('CONFLICT');
    expect(dataOf<{ hasPin: boolean }>(await me(token))).toMatchObject({
      hasPin: true,
    });
  });

  it('only one of two parallel set requests wins', async () => {
    const { token } = await session();
    const results = await Promise.all([
      call('post', '/auth/pin', { token }).send({ pin: '482916' }),
      call('post', '/auth/pin', { token }).send({ pin: '135790' }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });

  it('refuses a PIN that is not 6 digits, and a request with no session', async () => {
    const { token } = await session();
    for (const pin of ['12345', '1234567', 'abcdef', '']) {
      const res = await call('post', '/auth/pin', { token }).send({ pin });
      expect(res.status).toBe(400);
    }
    expect(
      (await call('post', '/auth/pin').send({ pin: '482916' })).status
    ).toBe(401);
  });

  it('refuses an unverified account', async () => {
    const user = await makeUser();
    const { res } = await loginAs(user);
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: null },
    });
    const out = await call('post', '/auth/pin', { token: tokenOf(res) }).send({
      pin: '482916',
    });
    expect(errorCode(out)).toBe('EMAIL_NOT_VERIFIED');
  });

  it('changes the PIN with the old PIN, and counts a wrong old PIN', async () => {
    const { user, token } = await session();
    await call('post', '/auth/pin', { token }).send({ pin: '482916' });
    const wrong = await call('patch', '/auth/pin', {
      token,
      headers: { 'x-transaction-pin': '000000' },
    }).send({ newPin: '135790' });
    expect(errorCode(wrong)).toBe('INVALID_PIN');
    expect((await pinOf(user.id)).pinFailedAttempts).toBe(1);

    const ok = await call('patch', '/auth/pin', {
      token,
      headers: { 'x-transaction-pin': '482916' },
    }).send({ newPin: '135790' });
    expect(ok.status).toBe(200);
    expect((await pinOf(user.id)).pinFailedAttempts).toBe(0);
    // The new PIN is the one that works now.
    const check = await call('patch', '/auth/pin', {
      token,
      headers: { 'x-transaction-pin': '135790' },
    }).send({ newPin: '246802' });
    expect(check.status).toBe(200);
    expect(enqueueNotification).toHaveBeenCalledWith(
      expect.objectContaining({ userId: user.id, type: 'PIN_CHANGED' })
    );
  });

  it('locks after five wrong old PINs, and a locked PIN is recovered with password and emailed code', async () => {
    const { user, token } = await session();
    await call('post', '/auth/pin', { token }).send({ pin: '482916' });
    for (let i = 0; i < 5; i += 1)
      await call('patch', '/auth/pin', {
        token,
        headers: { 'x-transaction-pin': '000000' },
      }).send({ newPin: '135790' });
    const locked = await call('patch', '/auth/pin', {
      token,
      headers: { 'x-transaction-pin': '482916' },
    }).send({ newPin: '135790' });
    expect(errorCode(locked)).toBe('PIN_LOCKED');
    expect(enqueueNotification).toHaveBeenCalledWith(
      expect.objectContaining({ userId: user.id, type: 'PIN_LOCKED' })
    );

    fakeEmail.outbox.length = 0;
    const requested = await call('post', '/auth/pin/otp', { token }).send({});
    expect(requested.status).toBe(200);
    expect(sentTo(user.email)).toHaveLength(1);
    // The email is about the PIN, not about a password.
    expect(fakeEmail.last()?.subject).toMatch(/PIN/i);
    expect(fakeEmail.last()?.text).not.toMatch(/reset your password/i);

    const recovered = await call('patch', '/auth/pin', { token }).send({
      newPin: '135790',
      password: PASSWORD,
      otp: lastCode(),
    });
    expect(recovered.status).toBe(200);
    expect(await pinOf(user.id)).toMatchObject({
      pinFailedAttempts: 0,
      pinLockedUntil: null,
    });
  });

  it('needs the old PIN or both the password and the code', async () => {
    const { token } = await session();
    await call('post', '/auth/pin', { token }).send({ pin: '482916' });
    const none = await call('patch', '/auth/pin', { token }).send({
      newPin: '135790',
    });
    expect(errorCode(none)).toBe('VALIDATION_ERROR');
    const half = await call('patch', '/auth/pin', { token }).send({
      newPin: '135790',
      password: PASSWORD,
    });
    expect(errorCode(half)).toBe('VALIDATION_ERROR');
  });

  it('refuses a wrong password on the recovery route without spending the emailed code', async () => {
    const { user, token } = await session();
    await call('post', '/auth/pin', { token }).send({ pin: '482916' });
    await clearOtpCooldown(user.id, 'PASSWORD_RESET');
    await call('post', '/auth/pin/otp', { token }).send({});
    const code = lastCode();
    const bad = await call('patch', '/auth/pin', { token }).send({
      newPin: '135790',
      password: 'not the password',
      otp: code,
    });
    expect(bad.status).toBe(403);
    expect(errorCode(bad)).toBe('FORBIDDEN');
    const good = await call('patch', '/auth/pin', { token }).send({
      newPin: '135790',
      password: PASSWORD,
      otp: code,
    });
    expect(good.status).toBe(200);
  });

  it('cannot change a PIN that was never set', async () => {
    const { token } = await session();
    const res = await call('patch', '/auth/pin', {
      token,
      headers: { 'x-transaction-pin': '482916' },
    }).send({ newPin: '135790' });
    expect(errorCode(res)).toBe('PIN_REQUIRED');
  });
});
