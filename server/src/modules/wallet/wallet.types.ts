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
  profitSpread?: Prisma.Decimal;
  providerName?: string;
  /** Generated when omitted. The same reference returns the same row. */
  reference?: string;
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
