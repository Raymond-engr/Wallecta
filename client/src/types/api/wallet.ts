import type { Money } from "./common";

export type TransactionCategory =
  | "DEPOSIT"
  | "WITHDRAWAL"
  | "P2P"
  | "BILLS"
  | "GIFTCARD"
  | "ESIM"
  | "FLIGHT"
  | "CARD"
  | "CRYPTO";

export type TransactionStatus = "PENDING" | "PROCESSING" | "SUCCESS" | "FAILED" | "REFUNDED";

export interface WalletSummary {
  availableBalance: Money;
  bonusBalance: Money;
  lockedBalance?: Money;
  currency: "NGN";
}

export interface WalletOverviewStats {
  rangeDays: 7 | 30;
  deposits: Money;
  depositsChangePercent: string;
  withdrawals: Money;
  withdrawalsChangePercent: string;
  transactionsCount: number;
  transactionsChangePercent: string;
}

export interface TransactionItem {
  id: string;
  title: string;
  category: TransactionCategory;
  categoryLabel: string;
  detail: string;
  amount: Money;
  direction: "CREDIT" | "DEBIT";
  status: TransactionStatus;
  createdAtLabel: string;
  logo?: string;
}

export interface WithdrawArgs {
  amount: Money;
  bankCode: string;
  accountNumber: string;
}

export interface WithdrawResult {
  reference: string;
  status: TransactionStatus | "PENDING_MANUAL_PAYOUT";
}
