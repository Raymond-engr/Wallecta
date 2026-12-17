import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import type * as Queues from '../../src/queues';
import type * as Telegram from '../../src/common/utils/telegram';
import { alertOps } from '../../src/common/utils/telegram';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis, redis } from '../../src/config/redis';
import { closeQueues, enqueue, JOBS, QUEUES } from '../../src/queues';
import { getBalances } from '../../src/modules/wallet';
import { fakeEmail } from '../../src/providers';
import { deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import { balances, del, signedIn } from '../helpers/identity-account';
import { call, errorCode, PASSWORD, sentTo } from '../helpers/identity';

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
vi.mock('../../src/common/utils/telegram', async (importOriginal) => ({
  ...(await importOriginal<typeof Telegram>()),
  alertOps: vi.fn().mockResolvedValue(undefined),
}));

beforeEach(() => {
  fakeEmail.outbox.length = 0;
  vi.mocked(getBalances).mockReset().mockResolvedValue(balances());
  vi.mocked(enqueue).mockClear();
  vi.mocked(alertOps).mockClear();
});

afterAll(async () => {
  await deleteUsers(['x']);
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('DELETE /account', () => {
  it('scrubs the person, keeps the row, ends every session and frees the email, username and phone', async () => {
    const { user: signed, token, device } = await signedIn();
    // The factory's phone is not a real Nigerian format; the signup below needs one.
    const user = await prisma.user.update({
      where: { id: signed.id },
      data: {
        phone: `+23480${String(Math.floor(Math.random() * 1e8)).padStart(8, '0')}`,
      },
    });
    const res = await del(token);
    expect(res.status).toBe(200);

    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(row.deletedAt).not.toBeNull();
    expect(row.email).not.toBe(user.email);
    expect(row.email).toMatch(/@wallecta\.invalid$/);
    expect(row.username).toMatch(/^deleted_/);
    expect(row.phone).toMatch(/^deleted-/);
    expect([row.firstName, row.lastName]).toEqual(['Deleted', 'User']);
    expect(row.pinHash).toBeNull();
    expect(row.dateOfBirth).toBeNull();
    expect(row.passwordHash).toBe('!deleted');
    expect(row.referralCode).toBe(user.referralCode);
    expect(JSON.stringify(row)).not.toContain(user.email);

    expect(
      await prisma.savedBeneficiary.count({ where: { userId: user.id } })
    ).toBe(0);
    expect(await redis.exists(`devices:${user.id}`)).toBe(0);
    expect((await call('get', '/users/me', { token })).status).toBe(401);
    const audit = await prisma.auditLog.findFirst({
      where: { entityId: user.id, action: 'ACCOUNT_DELETED' },
    });
    expect(audit).toMatchObject({ actorId: user.id });
    expect(JSON.stringify(audit)).not.toContain(user.email);

    // The old email tells the person it is done; nothing goes to the tombstone address.
    expect(sentTo(user.email)).toHaveLength(1);
    expect(
      fakeEmail.outbox.filter((m) => m.to.endsWith('.invalid'))
    ).toHaveLength(0);

    // Login is closed, and the freed email, username and phone can sign up again.
    const login = await call('post', '/auth/login', {
      headers: { 'x-device-id': device },
    }).send({ email: user.email, password: PASSWORD });
    expect(login.status).toBe(401);
    const again = await call('post', '/auth/register').send({
      firstName: 'New',
      lastName: 'Person',
      username: user.username,
      phone: user.phone,
      email: user.email,
      password: PASSWORD,
    });
    expect(again.status).toBe(201);
  });

  it('needs the word DELETE, then the PIN, and a wrong PIN is counted', async () => {
    const { user, token } = await signedIn();
    for (const body of [
      {},
      { confirmation: 'delete' },
      { confirmation: 'yes' },
    ]) {
      const res = await del(token, undefined, body);
      expect(res.status).toBe(400);
    }
    const pinTries = async () =>
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } }))
        .pinFailedAttempts;
    // A malformed request must not cost a PIN try.
    expect(await pinTries()).toBe(0);
    expect(errorCode(await del(token, null))).toBe('PIN_REQUIRED');
    expect(errorCode(await del(token, '000000'))).toBe('INVALID_PIN');
    expect(await pinTries()).toBe(1);
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { id: user.id } }))
        .deletedAt
    ).toBeNull();
  });

  it.each([
    ['available', { available: '0.01' }],
    ['card-funded', { restricted: '500.00' }],
    ['locked', { locked: '1200.00' }],
  ])(
    'refuses while money is left in the %s balance, and changes nothing',
    async (_name, held) => {
      const { user, token } = await signedIn();
      vi.mocked(getBalances).mockResolvedValue(balances(held));
      const res = await del(token);
      expect(errorCode(res)).toBe('ACTIVE_BALANCE_EXISTS');
      const row = await prisma.user.findUniqueOrThrow({
        where: { id: user.id },
      });
      expect(row.deletedAt).toBeNull();
      expect(row.email).toBe(user.email);
      expect(
        await prisma.savedBeneficiary.count({ where: { userId: user.id } })
      ).toBe(1);
      expect((await call('get', '/users/me', { token })).status).toBe(200);
    }
  );

  it('lets a person with only promo bonus go', async () => {
    const { token } = await signedIn();
    vi.mocked(getBalances).mockResolvedValue(balances({ bonus: '300.00' }));
    expect((await del(token)).status).toBe(200);
  });

  it('alerts ops when money lands between the check and the commit', async () => {
    const { user, token } = await signedIn();
    vi.mocked(getBalances)
      .mockResolvedValueOnce(balances())
      .mockResolvedValueOnce(balances({ available: '2000.00' }));
    expect((await del(token)).status).toBe(200);
    expect(alertOps).toHaveBeenCalledTimes(1);
    const call0 = JSON.stringify(vi.mocked(alertOps).mock.calls[0]);
    expect(call0).toContain(user.id);
    expect(call0).not.toContain(user.email);
  });

  it('answers a review account with 200, signs it out and queues the reset, without deleting it', async () => {
    const { user, token } = await signedIn({ isReviewSandbox: true });
    const res = await del(token);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ message: 'Your account was deleted' });
    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(row.deletedAt).toBeNull();
    expect(row.email).toBe(user.email);
    expect(enqueue).toHaveBeenCalledWith(
      QUEUES.maintenance,
      JOBS.maintenance.resetReviewSandbox,
      { userId: user.id }
    );
    expect((await call('get', '/users/me', { token })).status).toBe(401);
    expect(getBalances).not.toHaveBeenCalled();
  });

  it('needs a session', async () => {
    expect(
      (await call('delete', '/account').send({ confirmation: 'DELETE' })).status
    ).toBe(401);
  });
});
