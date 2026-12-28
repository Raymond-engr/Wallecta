import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import type * as Queues from '../../src/queues';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis, redis } from '../../src/config/redis';
import { closeQueues, enqueueNotification } from '../../src/queues';
import {
  deactivatePushToken,
  registerPushToken,
} from '../../src/modules/notifications';
import {
  findUserByHandle,
  getUserContact,
  setKycTier,
} from '../../src/modules/users';
import { fakeEmail } from '../../src/providers';
import { createUser, deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import { actor, call, dataOf, errorCode, freshIp } from '../helpers/identity';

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

describeIntegration('GET /users/lookup', () => {
  const lookup = (token: string, query: string, ip?: string) =>
    call(
      'get',
      `/users/lookup?query=${encodeURIComponent(query)}`,
      ip ? { token, ip } : { token }
    );

  it('finds by @username, bare username and email, and shows only a username and a short name', async () => {
    const { token } = await actor();
    const target = await prisma.user.update({
      where: { id: (await createUser()).id },
      data: { firstName: 'Ngozi', lastName: 'Eze' },
    });
    for (const q of [
      `@${target.username}`,
      target.username,
      target.email.toUpperCase(),
      `  @${target.username.toUpperCase()} `,
    ]) {
      const res = await lookup(token, q);
      expect(res.status).toBe(200);
      expect(dataOf(res)).toEqual({
        username: target.username,
        displayName: 'Ngozi E.',
      });
    }
    const res = await lookup(token, `@${target.username}`);
    const raw = JSON.stringify(res.body);
    for (const secret of [target.email, target.phone, target.id])
      expect(raw).not.toContain(secret);
  });

  it('finds nobody that cannot be paid: unknown, staff, suspended, unverified or deleted', async () => {
    const { token } = await actor();
    const hidden = [
      await createUser({ role: 'SUPER_ADMIN' }),
      await createUser({ isSuspended: true }),
      await createUser({ deletedAt: new Date() }),
    ];
    const unverified = await createUser();
    await prisma.user.update({
      where: { id: unverified.id },
      data: { emailVerifiedAt: null },
    });
    hidden.push(unverified);
    for (const user of hidden) {
      const res = await lookup(token, `@${user.username}`);
      expect(res.status).toBe(404);
      expect(errorCode(res)).toBe('NOT_FOUND');
    }
    expect((await lookup(token, '@nosuchperson')).status).toBe(404);
  });

  it('keeps review accounts and real accounts apart in both directions', async () => {
    const real = await actor();
    const reviewer = await actor({ isReviewSandbox: true });
    const reviewTarget = await createUser({ isReviewSandbox: true });
    const realTarget = await createUser();
    expect((await lookup(real.token, `@${reviewTarget.username}`)).status).toBe(
      404
    );
    expect(
      (await lookup(reviewer.token, `@${realTarget.username}`)).status
    ).toBe(404);
    expect(
      (await lookup(reviewer.token, `@${reviewTarget.username}`)).status
    ).toBe(200);
    expect((await lookup(real.token, `@${realTarget.username}`)).status).toBe(
      200
    );
  });

  it('refuses a query that is neither a username nor an email, and a missing session', async () => {
    const { token } = await actor();
    expect((await lookup(token, 'ab')).status).toBe(400);
    expect((await lookup(token, '@a b c')).status).toBe(404);
    expect((await call('get', '/users/lookup?query=@someone')).status).toBe(
      401
    );
  });

  it('is rate limited per user', async () => {
    const { user, token } = await actor();
    await redis.del(`rl:users-lookup:user:${user.id}`);
    let last = 0;
    for (let i = 0; i < 31; i += 1)
      last = (await lookup(token, '@nobodyhere', freshIp())).status;
    expect(last).toBe(429);
  });
});

describeIntegration('public functions (CONTRACTS section 9)', () => {
  it('findUserByHandle returns only what a sender may see, and null for who cannot be paid', async () => {
    const target = await createUser();
    const found = await findUserByHandle(`@${target.username}`);
    expect(found).toEqual({
      id: target.id,
      username: target.username,
      firstName: target.firstName,
      lastName: target.lastName,
    });
    expect(await findUserByHandle(target.email)).toMatchObject({
      id: target.id,
    });
    expect(await findUserByHandle('@nosuchperson')).toBeNull();
    expect(await findUserByHandle('not an address@@')).toBeNull();
    const staff = await createUser({ role: 'FINANCE_OPS' });
    expect(await findUserByHandle(`@${staff.username}`)).toBeNull();
  });

  it('getUserContact gives the contact and the sandbox flag, and refuses a deleted account', async () => {
    const reviewer = await createUser({ isReviewSandbox: true });
    expect(await getUserContact(reviewer.id)).toEqual({
      userId: reviewer.id,
      email: reviewer.email,
      phone: reviewer.phone,
      firstName: reviewer.firstName,
      lastName: reviewer.lastName,
      isReviewSandbox: true,
    });
    const gone = await createUser({ deletedAt: new Date() });
    await expect(getUserContact(gone.id)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
    await expect(
      getUserContact('00000000-0000-4000-8000-000000000000')
    ).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('setKycTier changes the tier inside the caller’s transaction and rolls back with it', async () => {
    const user = await createUser({ kycTier: 0 });
    await prisma.$transaction(async (tx) => {
      await setKycTier(user.id, 2, tx);
    });
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).kycTier
    ).toBe(2);
    await expect(
      prisma.$transaction(async (tx) => {
        await setKycTier(user.id, 1, tx);
        throw new Error('later step failed');
      })
    ).rejects.toThrow('later step failed');
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).kycTier
    ).toBe(2);
    await expect(
      prisma.$transaction((tx) =>
        setKycTier('00000000-0000-4000-8000-000000000000', 1, tx)
      )
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
