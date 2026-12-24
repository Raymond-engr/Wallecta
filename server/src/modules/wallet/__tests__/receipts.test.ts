import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { deleteUsers, truncateAll } from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { disconnectPrisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import { fakePayments } from '../../../providers/payments';
import { getReceipt } from '../../receipts';
import { D, key, makeUser } from './kit';
import { getTransactionByReference, reserveDebit } from '../wallet.service';
import { initializeFunding } from '../wallet.funding';
import { requestBankPayout } from '../wallet.payout';
import { transferP2P } from '../wallet.p2p';
import { handlePaystackEvent } from '../wallet.webhooks';
// Importing the module registers the wallet's receipt sources, as the app does.
import '../index';
import type { WebhookEvent } from '../../../generated/prisma/client';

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

const made: string[] = [];
const user = async (o: Parameters<typeof makeUser>[0]) => {
  const u = await makeUser(o);
  made.push(u.id);
  return u;
};
const lines = (r: { details: { label: string; value: string }[] }) =>
  Object.fromEntries(r.details.map((d) => [d.label, d.value]));

beforeEach(async () => {
  await truncateAll();
  fakePayments.control.reset();
  fakePayments.checkouts.clear();
  fakePayments.payments.clear();
});
afterAll(async () => {
  await deleteUsers(made);
  await disconnectPrisma();
  await disconnectRedis();
});

describeIntegration('receipts for wallet transactions', () => {
  it('a withdrawal receipt names the bank and account, with the number masked', async () => {
    const u = await user({ money: { AVAILABLE: '10000.00' } });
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
    const receipt = await getReceipt(u.id, t.reference);
    expect(lines(receipt)).toEqual({
      Bank: 'Fake Bank',
      'Account name': 'ADA OBI',
      'Account number': '******6789',
    });
    expect(JSON.stringify(receipt)).not.toContain('0123456789');
    expect(receipt.secrets).toEqual([]);
  });

  it('a transfer receipt names the other person on each side, and the note', async () => {
    const a = await user({ money: { AVAILABLE: '1000.00' } });
    const b = await user({});
    const { debit, credit } = await transferP2P({
      fromUserId: a.id,
      toUserId: b.id,
      amount: D('100.00'),
      note: 'lunch',
      idempotencyKey: key(),
    });
    const sent = lines(await getReceipt(a.id, debit.reference));
    expect(sent['Sent to']).toContain(`@${b.username}`);
    expect(sent.Note).toBe('lunch');
    expect(
      lines(await getReceipt(b.id, credit.reference))['Received from']
    ).toContain(`@${a.username}`);
    // Not each other's receipts.
    await expect(getReceipt(b.id, debit.reference)).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('a deposit receipt says how it was paid', async () => {
    const u = await user({});
    const { transaction } = await initializeFunding({
      userId: u.id,
      email: 'a@b.test',
      amount: D('10000.00'),
      idempotencyKey: key(),
    });
    fakePayments.setPayment(transaction.reference, {
      channel: 'bank_transfer',
    });
    await handlePaystackEvent({
      id: key(),
      payload: {
        event: 'charge.success',
        data: { reference: transaction.reference },
      },
    } as unknown as WebhookEvent);
    const receipt = await getReceipt(u.id, transaction.reference);
    expect(lines(receipt)['Paid with']).toBe('Bank transfer');
    expect(receipt.status).toBe('SUCCESS');
  });
});

describeIntegration('getTransactionByReference', () => {
  it('finds the owner’s transaction, ignoring case and spaces, and nobody else’s', async () => {
    const u = await user({ money: { AVAILABLE: '1000.00' } });
    const other = await user({});
    const t = await reserveDebit({
      userId: u.id,
      category: 'BILLS',
      amount: D('100.00'),
      idempotencyKey: key(),
    });
    expect((await getTransactionByReference(u.id, t.reference)).id).toBe(t.id);
    expect(
      (await getTransactionByReference(u.id, `  ${t.reference.toLowerCase()} `))
        .id
    ).toBe(t.id);
    await expect(
      getTransactionByReference(other.id, t.reference)
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(
      getTransactionByReference(u.id, 'WLT-NOPE')
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
