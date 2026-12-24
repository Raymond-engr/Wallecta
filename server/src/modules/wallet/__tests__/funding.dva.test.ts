import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { deleteUsers } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import type { WebhookEvent } from '../../../generated/prisma/client';
import { fakePayments } from '../../../providers/payments';
import { balances, D, expectLedgerIntact, key, makeUser } from './kit';
import {} from '../wallet.funding';
import {} from '../wallet.funding.fees';
import {} from '../wallet.settings';
import { handlePaystackEvent } from '../wallet.webhooks';
import { ensureVirtualAccount } from '../wallet.virtual-account';

vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../../users', () => ({
  getUserContact: vi.fn((userId: string) =>
    Promise.resolve({
      userId,
      email: 'a@b.test',
      phone: '+2348000000000',
      firstName: 'Ada',
      lastName: 'Obi',
    })
  ),
  findUserByHandle: vi.fn(),
}));
vi.mock('../../../queues', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  enqueueNotification: vi.fn().mockResolvedValue(undefined),
}));
import { alertOps } from '../../../common/utils/telegram';

const made: string[] = [];
const user = async (o: Parameters<typeof makeUser>[0]) => {
  const u = await makeUser(o);
  made.push(u.id);
  return u;
};
const event = (type: string, data: object) =>
  ({ id: key(), payload: { event: type, data } }) as unknown as WebhookEvent;

beforeEach(() => {
  fakePayments.control.reset();
  fakePayments.checkouts.clear();
  fakePayments.payments.clear();
  vi.mocked(alertOps).mockClear();
});
afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('funding by dedicated account', () => {
  it('creates one account per user, Tier 1 and up', async () => {
    const t0 = await user({ tier: 0 });
    await expect(ensureVirtualAccount(t0.id)).rejects.toMatchObject({
      code: 'KYC_TIER_REQUIRED',
    });
    const u = await user({});
    const [a, b] = await Promise.allSettled([
      ensureVirtualAccount(u.id),
      ensureVirtualAccount(u.id),
    ]);
    const again = await ensureVirtualAccount(u.id);
    expect(again.userId).toBe(u.id);
    expect(a.status === 'fulfilled' || b.status === 'fulfilled').toBe(true);
    expect(
      await prisma.virtualBankAccount.count({ where: { userId: u.id } })
    ).toBe(1);
  });

  it('credits a transfer into the account as withdrawable money for the flat fee, once', async () => {
    const u = await user({});
    const account = await ensureVirtualAccount(u.id);
    fakePayments.setPayment('PSK-DVA-1', {
      amount: D('20000.00'),
      channel: 'dedicated_nuban',
      feeNgn: D('300.00'),
      providerRef: '777',
      receiverAccountNumber: account.accountNumber,
    });
    const send = () =>
      handlePaystackEvent(
        event('charge.success', {
          reference: 'PSK-DVA-1',
          channel: 'dedicated_nuban',
        })
      );
    expect(await send()).toBe('handled');
    await Promise.all([send(), send()]);
    expect(await balances(u.id)).toMatchObject({
      available: '19950.00',
      restricted: '0.00',
    });
    const row = await prisma.transaction.findFirstOrThrow({
      where: { userId: u.id, category: 'DEPOSIT' },
    });
    expect(row).toMatchObject({
      status: 'SUCCESS',
      idempotencyKey: 'paystack:777',
    });
    // Paystack charged 300, the user paid 50: the margin is honestly negative.
    expect(
      [row.feeNgn, row.costNgn, row.profitSpreadNgn].map((d) => d.toFixed(2))
    ).toEqual(['50.00', '300.00', '-250.00']);
    await expectLedgerIntact();
  });

  it('does not credit a transfer into the dedicated account of a deleted user', async () => {
    const u = await user({});
    const account = await ensureVirtualAccount(u.id);
    await prisma.user.update({
      where: { id: u.id },
      data: { deletedAt: new Date() },
    });
    fakePayments.setPayment('PSK-DVA-3', {
      amount: D('5000.00'),
      channel: 'dedicated_nuban',
      providerRef: '779',
      receiverAccountNumber: account.accountNumber,
    });
    await handlePaystackEvent(
      event('charge.success', {
        reference: 'PSK-DVA-3',
        channel: 'dedicated_nuban',
      })
    );
    expect((await balances(u.id)).available).toBe('0.00');
    const row = await prisma.transaction.findFirstOrThrow({
      where: { userId: u.id, category: 'DEPOSIT' },
    });
    expect(row).toMatchObject({ status: 'PENDING', needsReview: true });
  });

  it('raises an alert, and credits nobody, for money into an account we cannot match', async () => {
    fakePayments.setPayment('PSK-DVA-2', {
      amount: D('1000.00'),
      channel: 'dedicated_nuban',
      providerRef: '778',
      receiverAccountNumber: '0000000000',
    });
    expect(
      await handlePaystackEvent(
        event('charge.success', {
          reference: 'PSK-DVA-2',
          channel: 'dedicated_nuban',
        })
      )
    ).toBe('ignored');
    expect(alertOps).toHaveBeenCalledWith(
      expect.stringMatching(/cannot match/),
      expect.any(Array),
      expect.any(String)
    );
  });
});
