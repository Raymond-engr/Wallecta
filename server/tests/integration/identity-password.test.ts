import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import type * as Queues from '../../src/queues';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis, redis } from '../../src/config/redis';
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
  newDeviceId,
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

const NEW_PASSWORD = 'a brand new password';
const me = (token: string) => call('get', '/users/me', { token });
const tokenOf = (res: { body: unknown }) =>
  dataOf<{ accessToken: string }>(res).accessToken;

describeIntegration('forgot-password and reset-password', () => {
  it('answers the same for a known and an unknown email, and mails only the known one', async () => {
    const user = await makeUser();
    const known = await call('post', '/auth/forgot-password').send({
      email: user.email,
    });
    const unknown = await call('post', '/auth/forgot-password').send({
      email: 'ghost@example.test',
    });
    expect(known.status).toBe(200);
    expect(known.body).toEqual(unknown.body);
    expect(sentTo(user.email)).toHaveLength(1);
    expect(sentTo('ghost@example.test')).toHaveLength(0);
  });

  it('changes the password, ends every session and forgets every device', async () => {
    const user = await makeUser();
    const a = await loginAs(user);
    const b = await loginAs(user, a.device);
    expect(await redis.zcard(`devices:${user.id}`)).toBe(1);
    const other = await loginAs(user);
    expect(await redis.zcard(`devices:${user.id}`)).toBe(2);

    await clearOtpCooldown(user.id, 'PASSWORD_RESET');
    await call('post', '/auth/forgot-password').send({ email: user.email });
    const resetDevice = newDeviceId();
    const res = await call('post', '/auth/reset-password', {
      headers: { 'x-device-id': resetDevice },
    }).send({ email: user.email, otp: lastCode(), newPassword: NEW_PASSWORD });
    expect(res.status).toBe(200);

    for (const session of [a, b, other])
      expect((await me(tokenOf(session.res))).status).toBe(401);
    // Only the device that did the reset stays trusted.
    expect(await redis.zcard(`devices:${user.id}`)).toBe(1);

    const old = await call('post', '/auth/login', {
      headers: { 'x-device-id': resetDevice },
    }).send({ email: user.email, password: PASSWORD });
    expect(old.status).toBe(401);
    const fresh = await call('post', '/auth/login', {
      headers: { 'x-device-id': resetDevice },
    }).send({ email: user.email, password: NEW_PASSWORD });
    expect(fresh.status).toBe(200);
    // Another device must prove itself again.
    const elsewhere = await call('post', '/auth/login', {
      headers: { 'x-device-id': a.device },
    }).send({ email: user.email, password: NEW_PASSWORD });
    expect(errorCode(elsewhere)).toBe('OTP_REQUIRED');
  });

  it('tells the owner by email and in the app that the password changed, with nothing secret in the job', async () => {
    const user = await makeUser();
    await call('post', '/auth/forgot-password').send({ email: user.email });
    await call('post', '/auth/reset-password').send({
      email: user.email,
      otp: lastCode(),
      newPassword: NEW_PASSWORD,
    });
    expect(enqueueNotification).toHaveBeenCalledTimes(1);
    const job = vi.mocked(enqueueNotification).mock.calls[0]![0];
    expect(job).toMatchObject({
      userId: user.id,
      type: 'PASSWORD_CHANGED',
      channels: ['email', 'in_app'],
    });
    expect(JSON.stringify(job)).not.toContain(NEW_PASSWORD);
  });

  it('a code works once, and a wrong code is counted', async () => {
    const user = await makeUser();
    await call('post', '/auth/forgot-password').send({ email: user.email });
    const code = lastCode();
    const wrong = await call('post', '/auth/reset-password').send({
      email: user.email,
      otp: code === '000000' ? '111111' : '000000',
      newPassword: NEW_PASSWORD,
    });
    expect(errorCode(wrong)).toBe('OTP_INVALID');
    const ok = await call('post', '/auth/reset-password').send({
      email: user.email,
      otp: code,
      newPassword: NEW_PASSWORD,
    });
    expect(ok.status).toBe(200);
    const replay = await call('post', '/auth/reset-password').send({
      email: user.email,
      otp: code,
      newPassword: 'yet another password',
    });
    expect(errorCode(replay)).toBe('OTP_INVALID');
  });

  it('answers an unknown email like a wrong code, and rejects a weak new password', async () => {
    const ghost = await call('post', '/auth/reset-password').send({
      email: 'ghost@example.test',
      otp: '123456',
      newPassword: NEW_PASSWORD,
    });
    expect(ghost.status).toBe(400);
    expect(errorCode(ghost)).toBe('OTP_INVALID');
    const weak = await call('post', '/auth/reset-password').send({
      email: 'ghost@example.test',
      otp: '123456',
      newPassword: 'short',
    });
    expect(errorCode(weak)).toBe('VALIDATION_ERROR');
  });

  it('a reset also verifies an address that was still unverified (the code proves the mailbox)', async () => {
    const user = await makeUser();
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: null },
    });
    await call('post', '/auth/forgot-password').send({ email: user.email });
    await call('post', '/auth/reset-password').send({
      email: user.email,
      otp: lastCode(),
      newPassword: NEW_PASSWORD,
    });
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } }))
        .emailVerifiedAt
    ).not.toBeNull();
  });
});
