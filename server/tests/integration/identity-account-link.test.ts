import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import type * as Queues from '../../src/queues';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis, redis } from '../../src/config/redis';
import { closeQueues, enqueue, JOBS, QUEUES } from '../../src/queues';
import { getBalances } from '../../src/modules/wallet';
import { fakeEmail } from '../../src/providers';
import { deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import { balances } from '../helpers/identity-account';
import {
  call,
  errorCode,
  makeUser,
  PASSWORD,
  sentTo,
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
  enqueue: vi.fn().mockResolvedValue(undefined),
  enqueueNotification: vi.fn().mockResolvedValue(undefined),
}));

beforeEach(() => {
  fakeEmail.outbox.length = 0;
  vi.mocked(getBalances).mockReset().mockResolvedValue(balances());
  vi.mocked(enqueue).mockClear();
});

afterAll(async () => {
  await deleteUsers(['x']);
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

const tokenFromEmail = () => {
  const url =
    /https:\/\/wallecta\.test\/account\/delete\?token=([A-Za-z0-9_-]{43})/.exec(
      fakeEmail.last()?.text ?? ''
    );
  if (!url?.[1]) throw new Error('no deletion link in the newest email');
  return url[1];
};
const ask = (email: string) =>
  call('post', '/account/deletion-request').send({ email });
const confirm = (token: string, password = PASSWORD) =>
  call('post', '/account/deletion-confirm').send({ token, password });

async function withLink() {
  const user = await makeUser();
  await redis.del(`account-deletion:cooldown:${user.id}`);
  await ask(user.email);
  return { user, token: tokenFromEmail() };
}

describeIntegration('deletion by email link', () => {
  it('answers the same for a known and an unknown email and mails only the known one', async () => {
    const user = await makeUser();
    const known = await ask(user.email);
    const unknown = await ask('ghost@example.test');
    expect(known.status).toBe(200);
    expect(known.body).toEqual(unknown.body);
    expect(sentTo(user.email)).toHaveLength(1);
    expect(sentTo('ghost@example.test')).toHaveLength(0);
    expect(fakeEmail.last()?.subject).toMatch(/delet/i);
  });

  it('keeps only a hash of the link in Redis, and a second ask in a minute sends nothing', async () => {
    const { user, token } = await withLink();
    const keys = await redis.keys('account-deletion:*');
    expect(keys.length).toBeGreaterThan(0);
    for (const key of keys) {
      expect(key).not.toContain(token);
      expect((await redis.get(key)) ?? '').not.toContain(token);
    }
    fakeEmail.outbox.length = 0;
    await ask(user.email);
    expect(fakeEmail.outbox).toHaveLength(0);
  });

  it('a newer link replaces the older one', async () => {
    const { user, token: first } = await withLink();
    await redis.del(`account-deletion:cooldown:${user.id}`);
    await ask(user.email);
    const second = tokenFromEmail();
    expect(second).not.toBe(first);
    expect(errorCode(await confirm(first))).toBe('VALIDATION_ERROR');
    expect((await confirm(second)).status).toBe(200);
  });

  it('deletes the account with the right password, once', async () => {
    const { user, token } = await withLink();
    const res = await confirm(token);
    expect(res.status).toBe(200);
    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(row.deletedAt).not.toBeNull();
    expect(row.email).not.toBe(user.email);
    const replay = await confirm(token);
    expect(replay.status).toBe(400);
    expect(errorCode(replay)).toBe('VALIDATION_ERROR');
  });

  it('parallel confirmations of one link delete once', async () => {
    const { token } = await withLink();
    // Hold every request at the balance check, so all of them have read the link before any
    // one spends it: the race is then certain, not a matter of timing.
    vi.mocked(getBalances).mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 60));
      return balances();
    });
    const results = await Promise.all(
      Array.from({ length: 6 }, () => confirm(token))
    );
    expect(results.map((r) => r.status).sort()).toEqual([
      200, 400, 400, 400, 400, 400,
    ]);
  });

  it('refuses a wrong password, and burns the link after five wrong tries', async () => {
    const { user, token } = await withLink();
    for (let i = 0; i < 4; i += 1)
      expect((await confirm(token, 'wrong-password')).status).toBe(401);
    expect(errorCode(await confirm(token, 'wrong-password'))).toBe(
      'UNAUTHORIZED'
    );
    // Now even the right password cannot use it.
    expect(errorCode(await confirm(token))).toBe('VALIDATION_ERROR');
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } }))
        .deletedAt
    ).toBeNull();
  });

  it('refuses an expired or invented link', async () => {
    const { token } = await withLink();
    for (const key of await redis.keys('account-deletion:*')) {
      if (!key.includes(':user:') && !key.includes(':cooldown:'))
        await redis.del(key);
    }
    expect(errorCode(await confirm(token))).toBe('VALIDATION_ERROR');
    expect(errorCode(await confirm('z'.repeat(43)))).toBe('VALIDATION_ERROR');
  });

  it('does not spend the link when a balance blocks the deletion', async () => {
    const { user, token } = await withLink();
    vi.mocked(getBalances).mockResolvedValue(balances({ available: '10.00' }));
    expect(errorCode(await confirm(token))).toBe('ACTIVE_BALANCE_EXISTS');
    vi.mocked(getBalances).mockResolvedValue(balances());
    expect((await confirm(token)).status).toBe(200);
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } }))
        .deletedAt
    ).not.toBeNull();
  });

  it('treats a review account like the signed-in route does', async () => {
    const reviewer = await makeUser({ isReviewSandbox: true });
    await ask(reviewer.email);
    const res = await confirm(tokenFromEmail());
    expect(res.status).toBe(200);
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: reviewer.id } }))
        .deletedAt
    ).toBeNull();
    expect(enqueue).toHaveBeenCalledWith(
      QUEUES.maintenance,
      JOBS.maintenance.resetReviewSandbox,
      { userId: reviewer.id }
    );
  });
});
