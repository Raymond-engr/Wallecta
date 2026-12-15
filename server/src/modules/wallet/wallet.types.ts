import type {
  Prisma,
  TransactionCategory,
  TransactionStatus,
} from '../../generated/prisma/client';

export type { ProviderOutcome } from '../../providers/types';

export type NewTransaction = {
  userId: string;
  category: TransactionCategory;
  /** Principal, fee excluded. */
  amount: Prisma.Decimal;
  /** Debit: the wallet pays amount + fee. Credit: the wallet gets amount - fee. */
  fee?: Prisma.Decimal;
  /** Net margin. May be set again at settlement, when the real cost is known. */
  profitSpread?: Prisma.Decimal;
  /** What Wallecta pays the provider or gateway for this transaction (0 if none). */
  cost?: Prisma.Decimal;
  /**
   * The rate, spread, markup and cap actually applied, copied when the transaction is
   * created (the `snapshot` from `getFxRate` and `getMarkup`). Later rate edits never change it.
   */
  pricingSnapshot?: Prisma.InputJsonObject;
  providerName?: string;
  /** Generated when omitted. The same reference returns the same row. */
  reference?: string;
  /**
   * The client's idempotency key (`getIdempotencyKey(req)`). Required on client-started money
   * routes: the same (userId, key) returns the same row, so a retried request finds its own transaction.
   */
  idempotencyKey?: string;
  metadata?: Prisma.InputJsonObject;
};

/** One payout pipeline for every bank payout (CONTRACTS section 8). */
export type BankPayoutRequest = {
  userId: string;
  amount: Prisma.Decimal;
  bank: { bankCode: string; accountNumber: string; accountName: string };
  /** Where the money comes from: the user's wallet, or a gift card or crypto sale. */
  source: 'USER' | 'GIFTCARD' | 'CRYPTO';
  reference?: string;
  idempotencyKey?: string;
};

export type Balances = {
  available: Prisma.Decimal;
  restricted: Prisma.Decimal;
  bonus: Prisma.Decimal;
  locked: Prisma.Decimal;
};

export type TransactionFilters = {
  category?: TransactionCategory;
  status?: TransactionStatus;
  from?: Date;
  to?: Date;
  page?: number;
  limit?: number;
};
