import { afterAll, expect, it, vi } from 'vitest';
import type * as Queues from '../../src/queues';
import { disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis, redis } from '../../src/config/redis';
import { closeQueues } from '../../src/queues';
import { deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import {
  call,
  clearOtpCooldown,
  dataOf,
  lastCode,
  loginAs,
  makeUser,
  refreshCookie,
} from '../helpers/identity';

vi.mock('../../src/modules/wallet', () => ({
  walletModule: { name: 'wallet', routes: [] },
  createWallet: vi.fn().mockResolvedValue(undefined),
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

afterAll(async () => {
  await deleteUsers(['x']);
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

const THIRTY_DAYS = 30 * 24 * 60 * 60;
const withCookie = (token: string) => ({ Cookie: `wallecta_refresh=${token}` });

// "Sign out everywhere" finds sessions through `sessions:user:<userId>`. A session kept alive by
// refreshing lives longer than 30 days, so the index must be renewed with it.
describeIntegration('the per-user session index', () => {
  it('is renewed to the full session lifetime on every refresh', async () => {
    const user = await makeUser();
    const { res } = await loginAs(user);
    await redis.expire(`sessions:user:${user.id}`, 100); // as if almost 30 days had passed
    const refreshed = await call('post', '/auth/refresh', {
      headers: withCookie(refreshCookie(res)!),
    }).send({});
    expect(refreshed.status).toBe(200);
    const ttl = await redis.ttl(`sessions:user:${user.id}`);
    expect(ttl).toBeGreaterThan(THIRTY_DAYS - 60);
  });

  it('is rebuilt at the next refresh when it had already lapsed, so a password reset reaches the session', async () => {
    const user = await makeUser();
    const { res } = await loginAs(user);
    // A session created before this fix, whose index has expired while the session lives on.
    await redis.del(`sessions:user:${user.id}`);
    const refreshed = await call('post', '/auth/refresh', {
      headers: withCookie(refreshCookie(res)!),
    }).send({});
    expect(refreshed.status).toBe(200);
    const access = dataOf<{ accessToken: string }>(refreshed).accessToken;
    const cookie = refreshCookie(refreshed)!;
    expect(await redis.scard(`sessions:user:${user.id}`)).toBe(1);

    await clearOtpCooldown(user.id, 'PASSWORD_RESET');
    await call('post', '/auth/forgot-password').send({ email: user.email });
    const reset = await call('post', '/auth/reset-password').send({
      email: user.email,
      otp: lastCode(),
      newPassword: 'a brand new password',
    });
    expect(reset.status).toBe(200);

    expect((await call('get', '/users/me', { token: access })).status).toBe(
      401
    );
    expect(
      (
        await call('post', '/auth/refresh', {
          headers: withCookie(cookie),
        }).send({})
      ).status
    ).toBe(401);
  });
});
