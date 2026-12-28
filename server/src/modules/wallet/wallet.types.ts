import type {
  Prisma,
  Transaction,
  TransactionCategory,
  TransactionStatus,
} from '../../generated/prisma/client';
import type { ProviderOutcome } from '../../providers/types';

export type { ProviderOutcome } from '../../providers/types';

/** The three buckets a user can hold money in. `LOCKED` is the hold and is never chosen by a caller. */
export type SpendBucket = 'AVAILABLE' | 'RESTRICTED' | 'BONUS';

export type NewTransaction = {
  userId: string;
  category: TransactionCategory;
  /** Principal, fee excluded. */
  amount: Prisma.Decimal;
  /** Debit: the wallet pays amount + fee. Credit: the wallet gets amount - fee. */
  fee?: Prisma.Decimal;
  /** Net margin. May be set again at settlement when the real cost is known. */
  profitSpread?: Prisma.Decimal;
  /** What Wallecta pays the provider or gateway for this transaction (0 if none). */
  cost?: Prisma.Decimal;
  /** The rate, markup and fee rule applied, copied at creation. */
  pricingSnapshot?: Prisma.InputJsonObject;
  providerName?: string;
  /** Generated when omitted. The same reference returns the same row. */
  reference?: string;
  /** The client's key. The same (userId, key) returns the same row. */
  idempotencyKey?: string;
  metadata?: Prisma.InputJsonObject;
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

export type BankDestination = {
  bankCode: string;
  accountNumber: string;
  accountName: string;
  /** Shown to the user. Looked up from the bank list when missing. */
  bankName?: string;
};

export type BankPayoutRequest = {
  userId: string;
  /** What arrives in the bank. The wallet pays this plus the withdrawal fee. */
  amount: Prisma.Decimal;
  bank: BankDestination;
  source: 'USER' | 'GIFTCARD' | 'CRYPTO';
  reference?: string;
  idempotencyKey?: string;
};

export type StatusResolver = (
  transaction: Transaction
) => Promise<ProviderOutcome>;
