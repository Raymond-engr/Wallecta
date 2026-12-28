import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { deleteUsers, truncateAll } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import type { WebhookEvent } from '../../../generated/prisma/client';
import { fakePayments } from '../../../providers/payments';
import { balances, D, expectLedgerIntact, key, makeUser } from './kit';
import { requestBankPayout } from '../wallet.payout';
import { handlePaystackEvent } from '../wallet.webhooks';

vi.mock('../../../config/features', async (importOriginal) => ({
  features: {
    ...(await importOriginal<{ features: Record<string, unknown> }>()).features,
    autoBankPayouts: true,
  },
}));
vi.mock('../../../common/utils/telegram', () => ({
  alertOps: vi.fn().mockResolvedValue(undefined),
}));
vi.mock('../../../queues', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  enqueueNotification: vi.fn().mockResolvedValue(undefined),
}));
import { alertOps } from '../../../common/utils/telegram';

const made: string[] = [];
const event = (type: string, data: object) =>
  ({ id: key(), payload: { event: type, data } }) as unknown as WebhookEvent;
const hook = (type: string, reference: string, extra: object = {}) =>
  handlePaystackEvent(
    event(type, {
      reference: reference.toLowerCase(),
      transfer_code: 'TRF_X',
      ...extra,
    })
  );
const row = (id: string) =>
  prisma.transaction.findUniqueOrThrow({ where: { id } });

async function startPending() {
  const u = await makeUser({ money: { AVAILABLE: '10000.00' } });
  made.push(u.id);
  fakePayments.control.queueNext('success', 'pending'); // recipient, then a transfer that is still pending
  const t = await requestBankPayout({
    userId: u.id,
    amount: D('5000.00'),
    source: 'USER',
    idempotencyKey: key(),
    bank: {
      bankCode: '999',
      accountNumber: '0123456789',
      accountName: 'ADA OBI',
    },
  });
  expect(t.status).toBe('PROCESSING');
  return { u, t };
}

beforeEach(async () => {
  await truncateAll();
  fakePayments.control.reset();
  vi.mocked(alertOps).mockClear();
});
afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('Paystack transfer webhooks', () => {
  it("transfer.success finishes the payout, found through Paystack's lowercase reference, and is safe to repeat", async () => {
    const { u, t } = await startPending();
    expect(await hook('transfer.success', t.reference)).toBe('handled');
    await Promise.all([
      hook('transfer.success', t.reference),
      hook('transfer.success', t.reference),
    ]);
    expect(await row(t.id)).toMatchObject({
      status: 'SUCCESS',
      providerRef: 'TRF_X',
    });
    expect(await balances(u.id)).toMatchObject({
      available: '4950.00',
      locked: '0.00',
    });
    await expectLedgerIntact();
  });

  it('transfer.failed releases the money to the user', async () => {
    const { u, t } = await startPending();
    await hook('transfer.failed', t.reference);
    expect(await row(t.id)).toMatchObject({ status: 'FAILED' });
    expect(await balances(u.id)).toMatchObject({
      available: '10000.00',
      locked: '0.00',
    });
  });

  it('transfer.reversed before success releases it; after success it refunds, fee included, and alerts', async () => {
    const early = await startPending();
    await hook('transfer.reversed', early.t.reference);
    expect(await row(early.t.id)).toMatchObject({ status: 'FAILED' });
    expect((await balances(early.u.id)).available).toBe('10000.00');

    const late = await startPending();
    await hook('transfer.success', late.t.reference);
    await hook('transfer.reversed', late.t.reference);
    await hook('transfer.reversed', late.t.reference);
    expect(await row(late.t.id)).toMatchObject({ status: 'REFUNDED' });
    expect(await balances(late.u.id)).toMatchObject({
      available: '10000.00',
      locked: '0.00',
    });
    expect(alertOps).toHaveBeenCalledWith(
      expect.stringMatching(/reversed/),
      expect.any(Array),
      expect.any(String)
    );
    await expectLedgerIntact();
  });

  it('a late failure after success moves no money and is flagged for a person', async () => {
    const { u, t } = await startPending();
    await hook('transfer.success', t.reference);
    await hook('transfer.failed', t.reference);
    expect(await row(t.id)).toMatchObject({
      status: 'SUCCESS',
      needsReview: true,
    });
    expect((await balances(u.id)).available).toBe('4950.00');
  });

  it('ignores transfers that are not ours, malformed events, and event types it does not use', async () => {
    expect(await hook('transfer.success', 'not-one-of-ours-0000')).toBe(
      'ignored'
    );
    expect(
      await handlePaystackEvent(event('transfer.success', { nothing: true }))
    ).toBe('ignored');
    expect(
      await handlePaystackEvent(event('customeridentification.success', {}))
    ).toBe('ignored');
    expect(
      await handlePaystackEvent({
        id: key(),
        payload: 'garbage',
      } as unknown as WebhookEvent)
    ).toBe('ignored');
  });
});
