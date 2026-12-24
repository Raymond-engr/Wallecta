import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../../app';
import { signIn, truncateAll } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import type { User } from '../../../generated/prisma/client';
import { fakePayments } from '../../../providers/payments';
import { closeQueues } from '../../../queues';
import { balances, D, expectLedgerIntact, key, makeUser } from './kit';
import {
  approveWithdrawal,
  rejectWithdrawal,
  requestBankPayout,
} from '../wallet.payout';

vi.mock('../../../config/features', async (importOriginal) => ({
  features: {
    ...(await importOriginal<{ features: Record<string, unknown> }>()).features,
    autoBankPayouts: false,
  },
}));
vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));

const transfers = () =>
  fakePayments.control.calls.filter((c) => c.method === 'transfer').length;

async function queued() {
  const user = await makeUser({ money: { AVAILABLE: '1000' } });
  const t = await requestBankPayout({
    userId: user.id,
    amount: D('900'),
    bank: { bankCode: '999', accountNumber: '0123456789', accountName: 'A B' },
    source: 'USER',
    idempotencyKey: key(),
  });
  return { user, t };
}

/**
 * Runs `release` while the wallet row is locked, so that it has passed its status check and is
 * waiting to move money, then approves. Approval needs no wallet lock to claim and send.
 */
async function approveWhile<T>(
  user: User,
  t: { id: string },
  staffId: string,
  release: () => Promise<T>
) {
  let open!: () => void;
  const gate = new Promise<void>((resolve) => (open = resolve));
  let locked!: () => void;
  const isLocked = new Promise<void>((resolve) => (locked = resolve));
  const holder = prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT id FROM wallets WHERE user_id = ${user.id}::uuid FOR UPDATE`;
      locked();
      await gate;
    },
    { timeout: 30_000 }
  );
  await isLocked;
  const releasing = release();
  releasing.catch(() => undefined);
  await new Promise((resolve) => setTimeout(resolve, 500));
  const approving = approveWithdrawal(t.id, staffId);
  await vi.waitFor(() => expect(transfers()).toBe(1), { timeout: 5_000 });
  open();
  await holder;
  return Promise.allSettled([releasing, approving]);
}

async function expectSentOnce(userId: string, id: string) {
  const row = await prisma.transaction.findUniqueOrThrow({ where: { id } });
  expect(row).toMatchObject({ status: 'SUCCESS', needsReview: false });
  // 1000 - 900 - 50 fee. The money left once and nothing came back.
  expect(await balances(userId)).toMatchObject({
    available: '50.00',
    locked: '0.00',
  });
  await expectLedgerIntact();
}

beforeEach(async () => {
  await truncateAll();
  fakePayments.control.reset();
});
afterAll(async () => {
  await truncateAll();
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration(
  'a queued withdrawal released while it is being approved',
  () => {
    it('a reject that lost the race moves no money and writes no audit row', async () => {
      const staff = await makeUser({});
      const { user, t } = await queued();
      const [rejected] = await approveWhile(user, t, staff.id, () =>
        rejectWithdrawal(t.id, staff.id, 'not this one')
      );
      expect(rejected).toMatchObject({
        status: 'rejected',
        reason: { code: 'CONFLICT' },
      });
      await expectSentOnce(user.id, t.id);
      expect(
        await prisma.auditLog.count({
          where: { action: 'wallet.withdrawal.reject' },
        })
      ).toBe(0);
    });

    it('the staff release route that lost the race answers 409 and moves no money', async () => {
      const staff = await makeUser({});
      await prisma.user.update({
        where: { id: staff.id },
        data: { role: 'FINANCE_OPS' },
      });
      const { token } = await signIn({ id: staff.id, role: 'FINANCE_OPS' });
      const { user, t } = await queued();
      const app = createApp();
      const [released] = await approveWhile(user, t, staff.id, async () =>
        request(app)
          .post(`/api/v1/admin/wallet/transactions/${t.id}/refund`)
          .set('Authorization', `Bearer ${token}`)
          .set('Idempotency-Key', key())
          .send({ reason: 'closing it' })
      );
      expect(released).toMatchObject({
        status: 'fulfilled',
        value: { status: 409 },
      });
      await expectSentOnce(user.id, t.id);
      expect(
        await prisma.auditLog.count({ where: { action: 'wallet.release' } })
      ).toBe(0);
    });
  }
);
