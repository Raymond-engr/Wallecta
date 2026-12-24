import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../../../app';
import { signIn, truncateAll } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import { fakePayments } from '../../../providers/payments';
import { closeQueues } from '../../../queues';
import { balances, D, expectLedgerIntact, key, makeUser } from './kit';
import { initializeFunding, verifyDeposit } from '../wallet.funding';
import { creditNow } from '../wallet.service';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));

const TWO_DAYS = 48 * 60 * 60 * 1000;

async function deposit(userId: string, amount: string) {
  const { transaction } = await initializeFunding({
    userId,
    email: 'a@b.test',
    amount: D(amount),
    idempotencyKey: key(),
  });
  return transaction;
}
const reread = (id: string) =>
  prisma.transaction.findUniqueOrThrow({ where: { id } });

/** A Tier 0 user with a second NGN 40,000 payment held back by the NGN 50,000 daily limit. */
async function heldDeposit() {
  const user = await makeUser({ tier: 0 });
  // Both checkouts are opened before either is paid, as two browser tabs would.
  const first = await deposit(user.id, '40000');
  const second = await deposit(user.id, '40000');
  await verifyDeposit(first);
  await verifyDeposit(second);
  const held = await reread(second.id);
  expect(held).toMatchObject({ status: 'PENDING', needsReview: true });
  // The next day: today's funding total is empty again.
  await prisma.transaction.update({
    where: { id: first.id },
    data: { settledAt: new Date(Date.now() - TWO_DAYS) },
  });
  return { user, held };
}

beforeEach(async () => {
  await truncateAll();
  fakePayments.control.reset();
  fakePayments.checkouts.clear();
});
afterAll(async () => {
  await truncateAll();
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('a deposit held for a person', () => {
  it('is not credited by the owner asking again, even once the limit has room', async () => {
    const { user, held } = await heldDeposit();
    // Staff settle it by hand, the only tool they have for a credit.
    await creditNow({
      userId: user.id,
      category: 'ADJUSTMENT',
      amount: held.amountNgn,
      bucket: 'RESTRICTED',
      idempotencyKey: key(),
    });
    const before = await balances(user.id);

    const { token } = await signIn(user);
    const res = await request(createApp())
      .get(`/api/v1/wallet/fund/verify?reference=${held.reference}`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(await balances(user.id)).toEqual(before);
    expect(await reread(held.id)).toMatchObject({
      status: 'PENDING',
      needsReview: true,
    });
    await expectLedgerIntact();
  });

  it('is credited when staff ask Paystack again', async () => {
    const { user, held } = await heldDeposit();
    const staff = await makeUser({});
    await prisma.user.update({
      where: { id: staff.id },
      data: { role: 'FINANCE_OPS' },
    });
    const { token } = await signIn({ id: staff.id, role: 'FINANCE_OPS' });
    const res = await request(createApp())
      .post(`/api/v1/admin/wallet/transactions/${held.id}/retry`)
      .set('Authorization', `Bearer ${token}`)
      .set('Idempotency-Key', key())
      .send({ reason: 'limit has room today' });
    expect(res.status).toBe(200);
    expect(await reread(held.id)).toMatchObject({ status: 'SUCCESS' });
    // 80,000 paid, less the 1.5% card fee on each.
    expect(await balances(user.id)).toMatchObject({ restricted: '78800.00' });
    await expectLedgerIntact();
  });
});
