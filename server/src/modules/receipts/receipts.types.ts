import type { Prisma } from '../../generated/prisma/client';
import type {
  TransactionCategory,
  TransactionStatus,
} from '../../generated/prisma/client';

/** One labelled line on a receipt, for example `{ label: 'Meter number', value: '0123456789' }`. */
export type ReceiptLine = { label: string; value: string };

/** What the owner sees for a transaction. Never the cost, the profit or the pricing snapshot. */
export type Receipt = {
  reference: string;
  category: TransactionCategory;
  /** The category in words, for display. */
  label: string;
  direction: 'CREDIT' | 'DEBIT';
  status: TransactionStatus;
  currency: 'NGN';
  /** Decimal strings with 2 places. */
  amount: string;
  fee: string;
  /** What moved in or out of the wallet: amount plus fee for a debit, amount minus fee for a credit. */
  total: string;
  createdAt: string;
  settledAt: string | null;
  /** Category lines that are safe to print and share: recipient, plan, route. */
  details: ReceiptLine[];
  /** Decrypted codes the buyer paid for: a utility token, a gift card code. Only on a SUCCESS receipt, only in the JSON, never in the PDF. */
  secrets: ReceiptLine[];
};

/** The part of a transaction a receipt source may look at. The source reads its own order by `id` and `userId`. */
export type ReceiptTransaction = {
  id: string;
  userId: string;
  reference: string;
  category: TransactionCategory;
  status: TransactionStatus;
  amountNgn: Prisma.Decimal;
  feeNgn: Prisma.Decimal;
  createdAt: Date;
  settledAt: Date | null;
};

export type ReceiptSourceResult = {
  details?: ReceiptLine[];
  secrets?: ReceiptLine[];
};

/**
 * Each module that sells something registers one for its category (bills, giftcards, esims,
 * flights; wallet for withdrawals and transfers). It returns the category's lines for the owner of
 * the transaction. It must read only rows of `transaction.id` and `transaction.userId`, and must
 * decrypt nothing the owner could not already see in their order view.
 */
export type ReceiptSource = (
  transaction: ReceiptTransaction
) => Promise<ReceiptSourceResult | null | undefined>;
