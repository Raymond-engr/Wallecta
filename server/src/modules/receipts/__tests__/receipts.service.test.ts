import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { disconnectPrisma, prisma } from '../../../config/prisma';
import { disconnectRedis } from '../../../config/redis';
import type {
  TransactionCategory,
  TransactionStatus,
  User,
} from '../../../generated/prisma/client';
import {
  createUser,
  deleteUsers,
  truncateAll,
} from '../../../../tests/helpers/factories';
import { describeIntegration } from '../../../../tests/helpers/infra';
import { getReceipt, renderReceiptPdf } from '../receipts.service';
import {
  clearReceiptSources,
  registerReceiptSource,
} from '../receipts.sources';

let ada: User;
let bayo: User;

const reference = () =>
  `WLT-20261216-${randomUUID().slice(0, 6).toUpperCase()}`;

async function makeTransaction(
  userId: string,
  overrides: Partial<{
    reference: string;
    category: TransactionCategory;
    status: TransactionStatus;
    direction: 'CREDIT' | 'DEBIT';
    amountNgn: string;
    feeNgn: string;
    settledAt: Date | null;
  }> = {}
) {
  return prisma.transaction.create({
    data: {
      userId,
      reference: reference(),
      direction: 'DEBIT',
      category: 'BILLS',
      status: 'SUCCESS',
      amountNgn: '1000.00',
      feeNgn: '50.00',
      // Internal columns that must never reach a receipt.
      costNgn: '970.12',
      profitSpreadNgn: '29.88',
      providerRef: 'VTU-INTERNAL-77',
      failureReason: 'vendor said nope',
      needsReview: true,
      pricingSnapshot: { discountRate: '0.03' },
      metadata: { internalNote: 'secret-note' },
      settledAt: new Date('2026-12-16T13:05:00Z'),
      ...overrides,
    },
  });
}

beforeEach(async () => {
  clearReceiptSources();
  // Truncate (not deleteMany): ledger_entries are append-only and block DELETE on transactions.
  await truncateAll();
  [ada, bayo] = await Promise.all([createUser(), createUser()]);
});

afterAll(async () => {
  await deleteUsers([ada.id, bayo.id]);
  await disconnectPrisma();
  await disconnectRedis();
});

beforeEach(async () => {
  clearReceiptSources();
  await prisma.transaction.deleteMany({});
});

describeIntegration('getReceipt', () => {
  it('shows the owner their transaction in money strings, with the total they paid', async () => {
    const tx = await makeTransaction(ada.id);
    const receipt = await getReceipt(ada.id, tx.reference);
    expect(receipt).toEqual({
      reference: tx.reference,
      category: 'BILLS',
      label: 'Bill payment',
      direction: 'DEBIT',
      status: 'SUCCESS',
      currency: 'NGN',
      amount: '1000.00',
      fee: '50.00',
      total: '1050.00',
      createdAt: tx.createdAt.toISOString(),
      settledAt: '2026-12-16T13:05:00.000Z',
      details: [],
      secrets: [],
    });
  });

  it('subtracts the fee from what a credit pays in', async () => {
    const tx = await makeTransaction(ada.id, {
      direction: 'CREDIT',
      category: 'DEPOSIT',
    });
    expect((await getReceipt(ada.id, tx.reference)).total).toBe('950.00');
  });

  it('never carries the cost, the margin, the vendor reference or the internal notes', async () => {
    const tx = await makeTransaction(ada.id);
    const text = JSON.stringify(await getReceipt(ada.id, tx.reference));
    for (const leak of [
      '970.12',
      '29.88',
      'VTU-INTERNAL-77',
      'vendor said nope',
      'discountRate',
      'secret-note',
      'needsReview',
      'costNgn',
    ])
      expect(text).not.toContain(leak);
  });

  it('finds a reference typed in lower case or with spaces', async () => {
    const tx = await makeTransaction(ada.id);
    const receipt = await getReceipt(
      ada.id,
      `  ${tx.reference.toLowerCase()} `
    );
    expect(receipt.reference).toBe(tx.reference);
  });

  it("answers NOT_FOUND for someone else's reference, exactly as for one that does not exist", async () => {
    const theirs = await makeTransaction(bayo.id);
    const foreign = await getReceipt(ada.id, theirs.reference).catch(
      (e: unknown) => e
    );
    const missing = await getReceipt(ada.id, 'WLT-20261216-ZZZZZZ').catch(
      (e: unknown) => e
    );
    expect(foreign).toMatchObject({
      code: 'NOT_FOUND',
      message: 'Receipt not found',
    });
    expect(missing).toMatchObject({
      code: 'NOT_FOUND',
      message: 'Receipt not found',
    });
  });
});

describeIntegration('receipt sources', () => {
  it('adds the category lines and the secrets of a successful purchase', async () => {
    const seen = vi.fn();
    registerReceiptSource('BILLS', (tx) => {
      seen(tx);
      return Promise.resolve({
        details: [{ label: 'Meter number', value: '0123456789' }],
        secrets: [{ label: 'Token', value: '1234-5678-9012-3456' }],
      });
    });
    const tx = await makeTransaction(ada.id);
    const receipt = await getReceipt(ada.id, tx.reference);
    expect(receipt.details).toEqual([
      { label: 'Meter number', value: '0123456789' },
    ]);
    expect(receipt.secrets).toEqual([
      { label: 'Token', value: '1234-5678-9012-3456' },
    ]);
    // The source is handed the owner's id and only the safe columns.
    expect(Object.keys(seen.mock.calls[0]?.[0] as object).sort()).toEqual([
      'amountNgn',
      'category',
      'createdAt',
      'direction',
      'feeNgn',
      'id',
      'reference',
      'settledAt',
      'status',
      'userId',
    ]);
    expect(seen.mock.calls[0]?.[0]).toMatchObject({
      id: tx.id,
      userId: ada.id,
    });
  });

  it.each(['PENDING', 'PROCESSING', 'FAILED', 'REFUNDED'] as const)(
    'keeps the secrets back while the status is %s',
    async (status) => {
      registerReceiptSource('BILLS', () =>
        Promise.resolve({
          details: [{ label: 'Meter number', value: '0123456789' }],
          secrets: [{ label: 'Token', value: 'abc' }],
        })
      );
      const tx = await makeTransaction(ada.id, { status, settledAt: null });
      const receipt = await getReceipt(ada.id, tx.reference);
      expect(receipt.secrets).toEqual([]);
      expect(receipt.details).toHaveLength(1);
      expect(receipt.settledAt).toBeNull();
    }
  );

  it('does not ask the source of another category', async () => {
    const giftcards = vi.fn(() => Promise.resolve({ secrets: [] }));
    registerReceiptSource('GIFTCARD', giftcards);
    const tx = await makeTransaction(ada.id, { category: 'BILLS' });
    await getReceipt(ada.id, tx.reference);
    expect(giftcards).not.toHaveBeenCalled();
  });

  it("does not ask any source for a reference that is not the caller's", async () => {
    const bills = vi.fn(() => Promise.resolve({ secrets: [] }));
    registerReceiptSource('BILLS', bills);
    const theirs = await makeTransaction(bayo.id);
    await getReceipt(ada.id, theirs.reference).catch(() => undefined);
    expect(bills).not.toHaveBeenCalled();
  });

  it('passes a source failure on rather than printing a receipt without the token', async () => {
    registerReceiptSource('BILLS', () => Promise.reject(new Error('db down')));
    const tx = await makeTransaction(ada.id);
    await expect(getReceipt(ada.id, tx.reference)).rejects.toThrow('db down');
  });

  it('accepts the same source twice, and refuses a different one for the same category', () => {
    const one = () => Promise.resolve({});
    registerReceiptSource('ESIM', one);
    expect(() => registerReceiptSource('ESIM', one)).not.toThrow();
    expect(() =>
      registerReceiptSource('ESIM', () => Promise.resolve({}))
    ).toThrow(/already registered for ESIM/);
  });
});

describeIntegration('renderReceiptPdf', () => {
  it("makes a PDF of the owner's receipt, without the secrets", async () => {
    registerReceiptSource('BILLS', () =>
      Promise.resolve({
        details: [{ label: 'Meter number', value: '0123456789' }],
        secrets: [{ label: 'Token', value: '1234-5678-9012-3456' }],
      })
    );
    const tx = await makeTransaction(ada.id);
    const pdf = await renderReceiptPdf(ada.id, tx.reference);
    const text = pdf.toString('latin1');
    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(text).toContain(`(${tx.reference})`);
    expect(text).toContain('(NGN 1,050.00)');
    expect(text).toContain('(0123456789)');
    expect(text).toContain('shown in the Wallecta app only');
    expect(text).not.toContain('1234-5678-9012-3456');
    expect(text).not.toContain('970.12');
  });

  it("answers NOT_FOUND for someone else's receipt", async () => {
    const theirs = await makeTransaction(bayo.id);
    await expect(
      renderReceiptPdf(ada.id, theirs.reference)
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('runs onto a second page when the details are long', async () => {
    registerReceiptSource('FLIGHT', () =>
      Promise.resolve({
        details: Array.from({ length: 40 }, (_, i) => ({
          label: `Passenger ${i + 1}`,
          value: `Passenger Name ${i + 1}`,
        })),
      })
    );
    const tx = await makeTransaction(ada.id, { category: 'FLIGHT' });
    const text = (await renderReceiptPdf(ada.id, tx.reference)).toString(
      'latin1'
    );
    expect(text).toContain('(Page 1 of 2)');
    expect(text).toContain('(Page 2 of 2)');
    expect(text).toContain('(Passenger Name 40)');
  });
});
