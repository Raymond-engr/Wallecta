import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { deleteUsers, truncateAll } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import { fakePayments } from '../../../providers/payments';
import { QUEUES, getQueue } from '../../../queues';
import { balances, D, expectLedgerIntact, key, makeUser } from './kit';
import {
  approveWithdrawal,
  rejectWithdrawal,
  requestBankPayout,
} from '../wallet.payout';
import { sweepSettlements } from '../wallet.sweeper';

const flags = vi.hoisted(() => ({ autoBankPayouts: true }));
vi.mock('../../../config/features', async (importOriginal) => ({
  features: {
    ...(await importOriginal<{ features: Record<string, unknown> }>()).features,
    ...flags,
    get autoBankPayouts() {
      return flags.autoBankPayouts;
    },
  },
}));
vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));
const notify = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
vi.mock('../../../queues', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  enqueueNotification: notify,
}));
import { alertOps } from '../../../common/utils/telegram';

const made: string[] = [];
const user = async (o: Parameters<typeof makeUser>[0]) => {
  const u = await makeUser(o);
  made.push(u.id);
  return u;
};
const bank = {
  bankCode: '999',
  accountNumber: '0123456789',
  accountName: 'ADA OBI',
};
const payout = (userId: string, amount: string, extra: object = {}) =>
  requestBankPayout({
    userId,
    amount: D(amount),
    bank,
    source: 'USER',
    idempotencyKey: key(),
    ...extra,
  });
const transfers = () =>
  fakePayments.control.calls.filter((c) => c.method === 'transfer');

beforeEach(async () => {
  // The sweeper looks at every open transaction, so each test starts from an empty database.
  await truncateAll();
  fakePayments.control.reset();
  flags.autoBankPayouts = true;
  vi.mocked(alertOps).mockClear();
  notify.mockClear();
});
afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('requestBankPayout (automatic)', () => {
  it('pays the bank, charges amount plus the NGN 50 fee, and tells the user', async () => {
    const u = await user({ money: { AVAILABLE: '10000.00' } });
    const t = await payout(u.id, '5000.00');
    expect(t).toMatchObject({
      status: 'SUCCESS',
      category: 'WITHDRAWAL',
      direction: 'DEBIT',
    });
    expect(t.feeNgn.toFixed(2)).toBe('50.00');
    expect(await balances(u.id)).toMatchObject({
      available: '4950.00',
      locked: '0.00',
    });
    expect(transfers()).toHaveLength(1);
    expect(transfers()[0]?.input).toMatchObject({
      reference: t.reference,
      bankCode: '999',
      accountNumber: '0123456789',
      recipientCode: 'RCP_FAKE_0123456789',
    });
    const w = await prisma.withdrawal.findUniqueOrThrow({
      where: { transactionId: t.id },
    });
    expect(w).toMatchObject({
      recipientCode: 'RCP_FAKE_0123456789',
      bankName: 'Fake Bank',
    });
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'WITHDRAWAL_COMPLETED',
        data: { reference: t.reference, amount: '5000.00' },
      }),
      expect.objectContaining({ jobId: `withdrawal-completed-${t.id}` })
    );
    // Finished at once, so there is no "queued" message first.
    expect(notify).not.toHaveBeenCalledWith(
      expect.objectContaining({ type: 'WITHDRAWAL_QUEUED' }),
      expect.anything()
    );
    await expectLedgerIntact();
  });

  it.each([
    ['5000.00', '10.00'],
    ['20000.00', '75.00'], // NGN 25 transfer fee + NGN 50 stamp duty from NGN 10,000
    ['100000.00', '100.00'],
  ])(
    'records what a %s payout costs Wallecta (%s) and the margin on the fee',
    async (amount, cost) => {
      const u = await user({ money: { AVAILABLE: '200000.00' } });
      const t = await payout(u.id, amount);
      expect(t.costNgn.toFixed(2)).toBe(cost);
      expect(t.profitSpreadNgn.toFixed(2)).toBe(D('50').sub(cost).toFixed(2));
    }
  );

  it('releases the money when Paystack says no, and alerts ops', async () => {
    const u = await user({ money: { AVAILABLE: '10000.00' } });
    fakePayments.control.queueNext('failed');
    const t = await payout(u.id, '5000.00');
    expect(t.status).toBe('FAILED');
    expect(await balances(u.id)).toMatchObject({
      available: '10000.00',
      locked: '0.00',
    });
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'WITHDRAWAL_FAILED' })
    );
    expect(alertOps).toHaveBeenCalledWith(
      expect.stringMatching(/payout failed/),
      expect.any(Array),
      expect.any(String)
    );
  });

  it('never refunds on pending: the money stays held until a re-query decides', async () => {
    const u = await user({ money: { AVAILABLE: '10000.00' } });
    fakePayments.control.queueNext('success', 'pending'); // recipient, then transfer
    const t = await payout(u.id, '5000.00');
    expect(t.status).toBe('PROCESSING');
    // A re-query is booked for half a minute out, ahead of the next sweep.
    const delayed = await getQueue(QUEUES.settlement).getJob(`requery-${t.id}`);
    expect(delayed?.data).toEqual({ transactionId: t.id });
    expect(delayed?.opts.delay).toBe(30_000);
    expect(await balances(u.id)).toMatchObject({
      available: '4950.00',
      locked: '5050.00',
    });

    expect(await sweepSettlements(new Date(Date.now() + 10_000))).toBe(0); // not due yet
    fakePayments.control.settle(t.reference, {
      status: 'success',
      providerRef: 'TRF_9',
    });
    expect(await sweepSettlements(new Date(Date.now() + 60_000))).toBe(1);
    expect(
      await prisma.transaction.findUniqueOrThrow({ where: { id: t.id } })
    ).toMatchObject({ status: 'SUCCESS', providerRef: 'TRF_9' });
    expect(await balances(u.id)).toMatchObject({
      available: '4950.00',
      locked: '0.00',
    });
    await expectLedgerIntact();
  });

  it('sends once however many times the same request arrives', async () => {
    const u = await user({ money: { AVAILABLE: '10000.00' } });
    const k = key();
    await Promise.all(
      Array.from({ length: 5 }, () =>
        payout(u.id, '5000.00', { idempotencyKey: k })
      )
    );
    await payout(u.id, '5000.00', { idempotencyKey: k });
    expect(transfers()).toHaveLength(1);
    expect(
      await prisma.transaction.count({
        where: { userId: u.id, category: 'WITHDRAWAL' },
      })
    ).toBe(1);
    expect((await balances(u.id)).available).toBe('4950.00');
  });

  it('a retry after a crash before the transfer carries on and still sends once', async () => {
    const u = await user({ money: { AVAILABLE: '10000.00' } });
    fakePayments.control.queueNext('unavailable'); // recipient lookup is down
    const first = await payout(u.id, '5000.00');
    expect(first.status).toBe('PENDING');
    expect(transfers()).toHaveLength(0);
    expect(await sweepSettlements(new Date(Date.now() + 10 * 60_000))).toBe(1);
    expect(
      (await prisma.transaction.findUniqueOrThrow({ where: { id: first.id } }))
        .status
    ).toBe('SUCCESS');
    expect(transfers()).toHaveLength(1);
  });

  it('ends the payout when Paystack rejects the recipient, with nothing sent', async () => {
    const u = await user({ money: { AVAILABLE: '10000.00' } });
    fakePayments.control.queueNext('rejected');
    const t = await payout(u.id, '5000.00');
    expect(t.status).toBe('FAILED');
    expect(transfers()).toHaveLength(0);
    expect((await balances(u.id)).available).toBe('10000.00');
  });

  it('enforces the range, the balance (fee included), the tier, and the daily limit', async () => {
    const u = await user({
      money: { AVAILABLE: '5040.00', RESTRICTED: '90000.00' },
    });
    await expect(payout(u.id, '99.99')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    await expect(payout(u.id, '10000001.00')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    await expect(payout(u.id, '5000.00')).rejects.toMatchObject({
      code: 'INSUFFICIENT_FUNDS',
    }); // 5050 needed
    const t0 = await user({ tier: 0, money: { AVAILABLE: '5000.00' } });
    await expect(payout(t0.id, '1000.00')).rejects.toMatchObject({
      code: 'KYC_TIER_REQUIRED',
    });
    await expect(
      payout(t0.id, '1000.00', { source: 'GIFTCARD' })
    ).resolves.toMatchObject({ status: 'SUCCESS' });
    const rich = await user({ tier: 1, money: { AVAILABLE: '900000.00' } });
    await payout(rich.id, '400000.00');
    await expect(payout(rich.id, '150000.00')).rejects.toMatchObject({
      code: 'LIMIT_EXCEEDED',
    });
  });
});

describeIntegration('requestBankPayout (manual queue)', () => {
  it('waits for a person when auto payouts are off, or the amount is over the limit', async () => {
    const u = await user({ money: { AVAILABLE: '500000.00' } });
    flags.autoBankPayouts = false;
    const a = await payout(u.id, '5000.00');
    flags.autoBankPayouts = true;
    const b = await payout(u.id, '250000.00'); // limit is NGN 200,000
    expect([a.status, b.status]).toEqual([
      'PENDING_MANUAL_PAYOUT',
      'PENDING_MANUAL_PAYOUT',
    ]);
    expect(transfers()).toHaveLength(0);
    expect((await balances(u.id)).locked).toBe('255100.00');
    expect(alertOps).toHaveBeenCalledTimes(2);
    expect(await sweepSettlements(new Date(Date.now() + 86_400_000))).toBe(0); // the sweeper leaves them to people
  });

  it('approve sends it once and records who approved; a second approve is refused', async () => {
    const admin = await user({});
    const u = await user({ money: { AVAILABLE: '10000.00' } });
    flags.autoBankPayouts = false;
    const queued = await payout(u.id, '5000.00');
    const done = await approveWithdrawal(queued.id, admin.id);
    expect(done.status).toBe('SUCCESS');
    expect(transfers()).toHaveLength(1);
    expect(
      await prisma.withdrawal.findUniqueOrThrow({
        where: { transactionId: queued.id },
      })
    ).toMatchObject({ approvedById: admin.id });
    expect(
      await prisma.auditLog.count({
        where: { entityId: queued.id, action: 'wallet.withdrawal.approve' },
      })
    ).toBe(1);
    await expect(approveWithdrawal(queued.id, admin.id)).rejects.toMatchObject({
      code: 'CONFLICT',
    });
    expect(transfers()).toHaveLength(1);
  });

  it('reject releases the money and records the reason', async () => {
    const admin = await user({});
    const u = await user({ money: { AVAILABLE: '10000.00' } });
    flags.autoBankPayouts = false;
    const queued = await payout(u.id, '5000.00');
    const done = await rejectWithdrawal(queued.id, admin.id, 'Name mismatch');
    expect(done).toMatchObject({ status: 'FAILED' });
    expect(done.failureReason).toMatch(/Name mismatch/);
    expect(await balances(u.id)).toMatchObject({
      available: '10000.00',
      locked: '0.00',
    });
    expect(
      await prisma.withdrawal.findUniqueOrThrow({
        where: { transactionId: queued.id },
      })
    ).toMatchObject({ rejectedReason: 'Name mismatch' });
    expect(transfers()).toHaveLength(0);
    await expectLedgerIntact();
  });
});
