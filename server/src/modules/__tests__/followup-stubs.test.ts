import { Prisma } from '../../generated/prisma/client';
import { describe, expect, it } from 'vitest';
import { AppError } from '../../common/errors';
import * as receipts from '../receipts';
import * as support from '../support';
import * as wallet from '../wallet';
import type { NewTransaction } from '../wallet';

// The stubs and types added by platform-followups (CONTRACTS sections 8 and 9).

describe('followup stubs', () => {
  it('the new async stubs reject with INTERNAL_ERROR naming what is missing', async () => {
    const calls: [string, Promise<unknown>][] = [
      ['wallet.beginProviderCall', wallet.beginProviderCall('t')],
      [
        'wallet.requestBankPayout',
        wallet.requestBankPayout({
          userId: 'u',
          amount: new Prisma.Decimal('1000.00'),
          bank: {
            bankCode: '058',
            accountNumber: '0123456789',
            accountName: 'A',
          },
          source: 'GIFTCARD',
          idempotencyKey: 'k',
        }),
      ],
      [
        'support.createTicket',
        support.createTicket('u', { type: 'REFUND', message: 'please' }),
      ],
      ['receipts.renderReceiptPdf', receipts.renderReceiptPdf('u', 'WLT-1')],
    ];
    for (const [name, call] of calls) {
      await expect(call).rejects.toBeInstanceOf(AppError);
      await expect(call).rejects.toMatchObject({
        code: 'INTERNAL_ERROR',
        message: `Not implemented: ${name}`,
      });
    }
  });

  it('NewTransaction carries the idempotency key, cost and pricing snapshot', () => {
    // Compile-time check: this object must type as a NewTransaction.
    const input: NewTransaction = {
      userId: 'u',
      category: 'BILLS',
      amount: new Prisma.Decimal('1000.00'),
      cost: new Prisma.Decimal('970.00'),
      pricingSnapshot: { discountRate: '0.03' },
      idempotencyKey: '3f2b8c1e-9d4a-4f6b-8a57-0c1d2e3f4a5b',
    };
    expect(input.cost?.toFixed(2)).toBe('970.00');
  });

  it('a success outcome can carry the real cost', () => {
    const outcome: wallet.ProviderOutcome = {
      status: 'success',
      costNgn: new Prisma.Decimal('970.00'),
    };
    expect(outcome.status === 'success' && outcome.costNgn?.toFixed(2)).toBe(
      '970.00'
    );
  });
});
