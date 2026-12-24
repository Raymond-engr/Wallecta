import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { truncateAll } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { AppError } from '../../../common/errors';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import type { WebhookEvent } from '../../../generated/prisma/client';
import { fakePayments } from '../../../providers/payments';
import { closeQueues } from '../../../queues';
import { balances, D, expectLedgerIntact, key, makeUser } from './kit';
import { openCredit } from '../wallet.service';
import { requeryTransaction, sweepSettlements } from '../wallet.sweeper';
import { handlePaystackEvent } from '../wallet.webhooks';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));

const HOUR = 60 * 60 * 1000;
const ACCOUNT = '9900000001';
const PAYSTACK_REF = 'PSK-TRANSFER-1';
const payment = {
  status: 'success' as const,
  amount: D('40000'),
  currency: 'NGN',
  channel: 'dedicated_nuban',
  feeNgn: D('300'),
  providerRef: '555001',
  receiverAccountNumber: ACCOUNT,
};

/** Paystack knows its own reference for a transfer, never ours. */
function likePaystack(extra: Partial<typeof payment> = {}) {
  return vi
    .spyOn(fakePayments, 'verifyTransaction')
    .mockImplementation((reference) =>
      reference === PAYSTACK_REF
        ? Promise.resolve({ ...payment, ...extra, reference })
        : Promise.reject(new AppError('PROVIDER_REJECTED'))
    );
}

async function withAccount(tier = 1) {
  const user = await makeUser({ tier });
  await prisma.virtualBankAccount.create({
    data: {
      userId: user.id,
      bankName: 'Fake Bank',
      accountNumber: ACCOUNT,
      accountName: 'A B',
      providerRef: 'CUS_1',
    },
  });
  return user;
}

const age = (id: string, ms: number) =>
  prisma.transaction.update({
    where: { id },
    data: { createdAt: new Date(Date.now() - ms) },
  });
const reread = (id: string) =>
  prisma.transaction.findUniqueOrThrow({ where: { id } });

beforeEach(async () => {
  await truncateAll();
  fakePayments.control.reset();
  vi.restoreAllMocks();
});
afterAll(async () => {
  await truncateAll();
  await closeQueues();
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('asking again about a dedicated-account payment', () => {
  it('the sweeper finishes one that was recorded but not credited', async () => {
    const user = await withAccount();
    // What is left if the process stops between recording the payment and crediting it.
    const row = await openCredit({
      userId: user.id,
      category: 'DEPOSIT',
      amount: payment.amount,
      providerName: 'paystack',
      idempotencyKey: `paystack:${payment.providerRef}`,
      metadata: {
        channel: 'dedicated_nuban',
        paystackReference: PAYSTACK_REF,
      },
    });
    await age(row.id, 25 * HOUR);
    likePaystack();

    await sweepSettlements();

    expect(await reread(row.id)).toMatchObject({ status: 'SUCCESS' });
    expect(await balances(user.id)).toMatchObject({ available: '39950.00' });
    await expectLedgerIntact();
  });

  it('a staff retry credits a held one, and never closes it when Paystack is down', async () => {
    const user = await withAccount(0);
    const spy = likePaystack({ amount: D('60000') });
    await handlePaystackEvent({
      id: key(),
      payload: {
        event: 'charge.success',
        data: { reference: PAYSTACK_REF, channel: 'dedicated_nuban' },
      },
    } as unknown as WebhookEvent);
    const held = await prisma.transaction.findFirstOrThrow({
      where: { userId: user.id },
    });
    expect(held).toMatchObject({ status: 'PENDING', needsReview: true });
    await age(held.id, 25 * HOUR);

    spy.mockRejectedValueOnce(new AppError('PROVIDER_UNAVAILABLE'));
    await requeryTransaction(await reread(held.id), new Date(), {
      byStaff: true,
    });
    expect(await reread(held.id)).toMatchObject({ status: 'PENDING' });

    // Upgraded to Tier 1, so the amount is now within the limit.
    await prisma.user.update({ where: { id: user.id }, data: { kycTier: 1 } });
    await requeryTransaction(await reread(held.id), new Date(), {
      byStaff: true,
    });
    expect(await reread(held.id)).toMatchObject({ status: 'SUCCESS' });
    expect(await balances(user.id)).toMatchObject({ available: '59950.00' });
    await expectLedgerIntact();
  });
});
