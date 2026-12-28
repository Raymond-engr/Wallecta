import { randomBytes } from 'node:crypto';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import type * as Queues from '../../src/queues';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis } from '../../src/config/redis';
import { closeQueues, enqueueNotification } from '../../src/queues';
import {
  deactivatePushToken,
  registerPushToken,
} from '../../src/modules/notifications';

import { fakeEmail } from '../../src/providers';
import { createUser, deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import {
  actor,
  call,
  clearOtpCooldown,
  dataOf,
  errorCode,
  lastCode,
  newPhone,
  sentTo,
} from '../helpers/identity';

vi.mock('../../src/queues', async (importOriginal) => ({
  ...(await importOriginal<typeof Queues>()),
  enqueueNotification: vi.fn().mockResolvedValue(undefined),
}));
// A full replacement, not a partial one: users and notifications import each other, so loading
// the real notifications module here would pull in a second, unmocked copy of users.
vi.mock('../../src/modules/notifications', () => ({
  notificationsModule: { name: 'notifications', routes: [] },
  NOTIFICATION_TYPES: {},
  registerPushToken: vi.fn().mockResolvedValue(undefined),
  deactivatePushToken: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../../src/modules/wallet', () => ({
  walletModule: { name: 'wallet', routes: [] },
  createWallet: vi.fn().mockResolvedValue(undefined),
}));

beforeEach(() => {
  fakeEmail.outbox.length = 0;
  vi.mocked(enqueueNotification).mockClear();
  vi.mocked(registerPushToken).mockClear();
  vi.mocked(deactivatePushToken).mockClear();
});

afterAll(async () => {
  await deleteUsers(['x']);
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('GET and PATCH /users/me', () => {
  it('returns the profile and nothing secret', async () => {
    const { user, token } = await actor();
    const res = await call('get', '/users/me', { token });
    expect(res.status).toBe(200);
    expect(dataOf(res)).toMatchObject({
      id: user.id,
      email: user.email,
      username: user.username,
      kycTier: user.kycTier,
      hasPin: false,
      emailVerified: true,
      role: 'USER',
    });
    expect(JSON.stringify(res.body)).not.toMatch(
      /passwordHash|pinHash|argon2|isReviewSandbox|deletedAt/
    );
  });

  it('needs a session', async () => {
    expect((await call('get', '/users/me').send()).status).toBe(401);
  });

  it('updates names and date of birth', async () => {
    const { token } = await actor();
    const res = await call('patch', '/users/me', { token }).send({
      firstName: ' Chidi ',
      lastName: "O'Neil",
      dateOfBirth: '1994-03-09',
    });
    expect(res.status).toBe(200);
    expect(dataOf(res)).toMatchObject({
      firstName: 'Chidi',
      lastName: "O'Neil",
      dateOfBirth: '1994-03-09',
    });
  });

  it('refuses email and username changes, an empty body and a future birth date', async () => {
    const { token } = await actor();
    for (const body of [
      { email: 'new@example.test' },
      { username: 'newname' },
      { role: 'SUPER_ADMIN' },
      { kycTier: 2 },
      {},
      { dateOfBirth: '2999-01-01' },
    ]) {
      const res = await call('patch', '/users/me', { token }).send(body);
      expect(res.status).toBe(400);
      expect(errorCode(res)).toBe('VALIDATION_ERROR');
    }
  });

  it('changes the phone only with a code emailed to the account', async () => {
    const { user, token } = await actor();
    const phone = newPhone();
    const ask = await call('patch', '/users/me', { token }).send({
      firstName: 'Zed',
      phone,
    });
    expect(ask.status).toBe(403);
    expect(errorCode(ask)).toBe('OTP_REQUIRED');
    expect(sentTo(user.email)).toHaveLength(1);
    expect(fakeEmail.last()?.subject).toMatch(/phone/i);
    // Nothing was applied, not even the name sent with it.
    const before = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
    });
    expect(before.phone).toBe(user.phone);
    expect(before.firstName).toBe(user.firstName);

    const code = lastCode();
    const wrong = await call('patch', '/users/me', {
      token,
      headers: { 'x-otp-code': code === '000000' ? '111111' : '000000' },
    }).send({ phone });
    expect(errorCode(wrong)).toBe('OTP_INVALID');

    const done = await call('patch', '/users/me', {
      token,
      headers: { 'x-otp-code': code },
    }).send({
      firstName: 'Zed',
      phone,
    });
    expect(done.status).toBe(200);
    expect(dataOf(done)).toMatchObject({ phone, firstName: 'Zed' });
    expect(enqueueNotification).toHaveBeenCalledWith(
      expect.objectContaining({ userId: user.id, type: 'PHONE_CHANGED' })
    );
  });

  it('says a taken number is taken before it sends or spends a code', async () => {
    const { token } = await actor();
    const other = await prisma.user.update({
      where: { id: (await createUser()).id },
      data: { phone: newPhone() },
    });
    const res = await call('patch', '/users/me', { token }).send({
      phone: other.phone,
    });
    expect(res.status).toBe(409);
    expect(errorCode(res)).toBe('CONFLICT');
    expect(fakeEmail.outbox).toHaveLength(0);
  });

  it('a phone sent unchanged needs no code', async () => {
    const { user, token } = await actor();
    const phone = newPhone();
    await prisma.user.update({ where: { id: user.id }, data: { phone } });
    const res = await call('patch', '/users/me', { token }).send({
      phone,
      firstName: 'Same',
    });
    expect(res.status).toBe(200);
    expect(fakeEmail.outbox).toHaveLength(0);
  });

  it('a malformed code header is refused, and a signup code cannot be replayed here after verification', async () => {
    const { user, token } = await actor();
    const bad = await call('patch', '/users/me', {
      token,
      headers: { 'x-otp-code': '12' },
    }).send({
      phone: newPhone(),
    });
    expect(errorCode(bad)).toBe('OTP_INVALID');
    // Verified accounts cannot be given a signup code through the public verify route.
    await clearOtpCooldown(user.id, 'VERIFY_EMAIL');
    await call('patch', '/users/me', { token }).send({ phone: newPhone() });
    const replay = await call('post', '/auth/verify-email').send({
      email: user.email,
      otp: lastCode(),
    });
    expect(errorCode(replay)).toBe('OTP_INVALID');
  });
});

describeIntegration('push tokens', () => {
  it('hands the token to the notifications module for the signed-in user', async () => {
    const { user, token } = await actor();
    const pushToken = `ExponentPushToken[${randomBytes(8).toString('hex')}]`;
    const res = await call('post', '/users/push-token', { token }).send({
      token: pushToken,
      platform: 'IOS',
    });
    expect(res.status).toBe(200);
    expect(registerPushToken).toHaveBeenCalledWith(user.id, pushToken, 'IOS');
    const out = await call('delete', '/users/push-token', { token }).send({
      token: pushToken,
    });
    expect(out.status).toBe(200);
    expect(deactivatePushToken).toHaveBeenCalledWith(pushToken);
  });

  it('refuses a bad platform or a missing token, and an anonymous caller', async () => {
    const { token } = await actor();
    expect(
      (
        await call('post', '/users/push-token', { token }).send({
          token: 'x'.repeat(20),
          platform: 'PALM',
        })
      ).status
    ).toBe(400);
    expect(
      (
        await call('post', '/users/push-token', { token }).send({
          platform: 'IOS',
        })
      ).status
    ).toBe(400);
    expect(
      (
        await call('post', '/users/push-token').send({
          token: 'x'.repeat(20),
          platform: 'IOS',
        })
      ).status
    ).toBe(401);
    expect(registerPushToken).not.toHaveBeenCalled();
  });
});
