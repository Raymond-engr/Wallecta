import { prisma } from '../../config/prisma';
import type { ReceiptTransaction } from './receipts.types';

/**
 * OWNERSHIP EXCEPTION. The wallet module owns `Transaction`, and CONTRACTS section 8 has no lookup
 * by reference (only `getTransaction(userId, transactionId)`). This is the one place receipts reads
 * that table, narrowly: the owner's row by reference, and only the columns a receipt may show
 * (never `costNgn`, `profitSpreadNgn`, `pricingSnapshot`, `providerRef`, `failureReason`, `metadata`
 * or `needsReview`). When wallet exports `getTransactionByReference(userId, reference)`, replace the
 * body of this function with a call to it (see the handoff, Requests).
 *
 * A reference that does not exist and one that belongs to someone else look the same: null.
 */
export async function findOwnedTransaction(
  userId: string,
  reference: string
): Promise<(ReceiptTransaction & { direction: 'CREDIT' | 'DEBIT' }) | null> {
  return prisma.transaction.findFirst({
    where: { userId, reference },
    select: {
      id: true,
      userId: true,
      reference: true,
      direction: true,
      category: true,
      status: true,
      amountNgn: true,
      feeNgn: true,
      createdAt: true,
      settledAt: true,
    },
  });
}
