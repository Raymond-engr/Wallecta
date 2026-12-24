import { randomUUID } from 'node:crypto';
import type { Job } from 'bullmq';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import type * as Queues from '../../src/queues';
import { prisma, disconnectPrisma } from '../../src/config/prisma';
import { disconnectRedis, redis } from '../../src/config/redis';
import { closeQueues } from '../../src/queues';
import { creditNow, debitNow, getBalances } from '../../src/modules/wallet';
import { resetReviewSandbox } from '../../src/modules/users';
import { createUser, deleteUsers } from '../helpers/factories';
import { describeIntegration } from '../helpers/infra';
import { balances, PIN } from '../helpers/identity-account';
import { call, dataOf, loginAs, makeUser } from '../helpers/identity';

vi.mock('../../src/modules/wallet', () => ({
  walletModule: { name: 'wallet', routes: [] },
  createWallet: vi.fn().mockResolvedValue(undefined),
  getBalances: vi.fn(),
  creditNow: vi.fn().mockResolvedValue(undefined),
  debitNow: vi.fn().mockResolvedValue(undefined),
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
  vi.mocked(getBalances).mockReset().mockResolvedValue(balances());
  vi.mocked(creditNow).mockClear();
  vi.mocked(debitNow).mockClear();
});

afterAll(async () => {
  await deleteUsers(['x']);
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

const job = (userId: string, id = `job-${randomUUID().slice(0, 6)}`) =>
  ({ id, data: { userId } }) as unknown as Job<{ userId: string }>;

async function reviewer() {
  const user = await makeUser({ isReviewSandbox: true, pin: PIN });
  await prisma.user.update({
    where: { id: user.id },
    data: {
      pinFailedAttempts: 4,
      pinLockedUntil: new Date(Date.now() + 60_000),
    },
  });
  await prisma.savedBeneficiary.create({
    data: {
      userId: user.id,
      category: 'AIRTIME',
      label: 'Line',
      identifier: '08030000000',
    },
  });
  const { res } = await loginAs(user);
  return { user, token: dataOf<{ accessToken: string }>(res).accessToken };
}

describeIntegration('maintenance:reset-review-sandbox', () => {
  it('tops the available balance back up to NGN 250,000', async () => {
    const { user } = await reviewer();
    vi.mocked(getBalances).mockResolvedValue(
      balances({ available: '100000.00' })
    );
    await resetReviewSandbox(job(user.id, 'j1'));
    expect(creditNow).toHaveBeenCalledTimes(1);
    const input = vi.mocked(creditNow).mock.calls[0]![0];
    expect(input).toMatchObject({
      userId: user.id,
      category: 'ADJUSTMENT',
      bucket: 'AVAILABLE',
      idempotencyKey: 'sandbox-reset-j1-credit',
    });
    expect(input.amount.toString()).toBe('150000');
    expect(debitNow).not.toHaveBeenCalled();
  });

  it('takes back what was spent in excess, and does nothing when the balance is already right', async () => {
    const { user } = await reviewer();
    vi.mocked(getBalances).mockResolvedValue(
      balances({ available: '400000.00' })
    );
    await resetReviewSandbox(job(user.id, 'j2'));
    expect(debitNow).toHaveBeenCalledTimes(1);
    expect(vi.mocked(debitNow).mock.calls[0]![0].amount.toString()).toBe(
      '150000'
    );
    expect(creditNow).not.toHaveBeenCalled();

    vi.mocked(debitNow).mockClear();
    vi.mocked(getBalances).mockResolvedValue(
      balances({ available: '250000.00' })
    );
    await resetReviewSandbox(job(user.id, 'j3'));
    expect(debitNow).not.toHaveBeenCalled();
    expect(creditNow).not.toHaveBeenCalled();
  });

  it('clears card-funded money first so the opening balance is plain available money', async () => {
    const { user } = await reviewer();
    vi.mocked(getBalances)
      .mockResolvedValueOnce(
        balances({ available: '250000.00', restricted: '5000.00' })
      )
      .mockResolvedValueOnce(balances({ available: '250000.00' }));
    await resetReviewSandbox(job(user.id, 'j4'));
    expect(debitNow).toHaveBeenCalledTimes(1);
    expect(vi.mocked(debitNow).mock.calls[0]![0]).toMatchObject({
      idempotencyKey: 'sandbox-reset-j4-restricted',
    });
    expect(creditNow).not.toHaveBeenCalled();
  });

  it('signs the reviewer out, forgets devices and beneficiaries, and clears the PIN lock', async () => {
    const { user, token } = await reviewer();
    vi.mocked(getBalances).mockResolvedValue(
      balances({ available: '250000.00' })
    );
    await resetReviewSandbox(job(user.id));
    expect((await call('get', '/users/me', { token })).status).toBe(401);
    expect(await redis.exists(`devices:${user.id}`)).toBe(0);
    expect(
      await prisma.savedBeneficiary.count({ where: { userId: user.id } })
    ).toBe(0);
    const row = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(row).toMatchObject({
      pinFailedAttempts: 0,
      pinLockedUntil: null,
      deletedAt: null,
    });
    expect(row.pinHash).not.toBeNull();
  });

  it('never touches a real account, whatever the job says', async () => {
    const real = await createUser();
    await prisma.savedBeneficiary.create({
      data: {
        userId: real.id,
        category: 'AIRTIME',
        label: 'Line',
        identifier: '08030000000',
      },
    });
    await resetReviewSandbox(job(real.id));
    expect(
      await prisma.savedBeneficiary.count({ where: { userId: real.id } })
    ).toBe(1);
    expect(getBalances).not.toHaveBeenCalled();
    expect(creditNow).not.toHaveBeenCalled();
    expect(debitNow).not.toHaveBeenCalled();
    await resetReviewSandbox(job(randomUUID()));
  });
});
