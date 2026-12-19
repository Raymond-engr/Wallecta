import { Prisma } from '../../generated/prisma/client';
import { describe, expect, it } from 'vitest';
import type * as wallet from '../wallet';
import type { NewTransaction } from '../wallet';

// The types added by platform-followups (CONTRACTS section 8). Its stubs (wallet.beginProviderCall and
// requestBankPayout, createTicket, renderReceiptPdf) are real now and tested in their own modules.

describe('followup stubs', () => {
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
