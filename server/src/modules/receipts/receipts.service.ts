import { AppError } from '../../common/errors';
import { toMoneyString } from '../../common/utils/money';
import { CATEGORY_LABELS } from './receipts.format';
import { buildReceiptPdf } from './receipts.pdf';
import { getReceiptSource } from './receipts.sources';
import { findOwnedTransaction } from './receipts.transaction';
import type { Receipt, ReceiptLine } from './receipts.types';

// CONTRACTS section 9.

export type { Receipt, ReceiptLine } from './receipts.types';

/** Receipt references are printed in capitals; a user may type them in any case. */
const normalize = (reference: string) => reference.trim().toUpperCase();

/**
 * The receipt of the user's own transaction. A reference that is missing or belongs to someone else
 * is NOT_FOUND. The category's own lines come from the module that sold it (`registerReceiptSource`);
 * a category with no source still gets the common part.
 */
export async function getReceipt(
  userId: string,
  reference: string
): Promise<Receipt> {
  const transaction = await findOwnedTransaction(userId, normalize(reference));
  if (!transaction) throw new AppError('NOT_FOUND', 'Receipt not found');

  const source = getReceiptSource(transaction.category);
  const extra = source ? await source(transaction) : null;
  const details: ReceiptLine[] = extra?.details ?? [];
  // Codes are shown for a completed purchase only: not while it is pending, and not after a refund.
  const secrets: ReceiptLine[] =
    transaction.status === 'SUCCESS' ? (extra?.secrets ?? []) : [];

  const credit = transaction.direction === 'CREDIT';
  const total = credit
    ? transaction.amountNgn.minus(transaction.feeNgn)
    : transaction.amountNgn.plus(transaction.feeNgn);
  return {
    reference: transaction.reference,
    category: transaction.category,
    label: CATEGORY_LABELS[transaction.category],
    direction: transaction.direction,
    status: transaction.status,
    currency: 'NGN',
    amount: toMoneyString(transaction.amountNgn),
    fee: toMoneyString(transaction.feeNgn),
    total: toMoneyString(total),
    createdAt: transaction.createdAt.toISOString(),
    settledAt: transaction.settledAt
      ? transaction.settledAt.toISOString()
      : null,
    details,
    secrets,
  };
}

/**
 * The receipt as a branded PDF for the owner of `reference`. The PDF is made to be shared, so it
 * leaves out the secret lines (codes and tokens) and says they are in the app.
 */
export async function renderReceiptPdf(
  userId: string,
  reference: string
): Promise<Buffer> {
  return buildReceiptPdf(await getReceipt(userId, reference));
}
