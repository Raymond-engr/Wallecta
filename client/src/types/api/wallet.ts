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
  reference?: string;
  title: string;
  category: TransactionCategory;
  categoryLabel: string;
  detail: string;
  amount: Money;
  fee?: Money;
  direction: "CREDIT" | "DEBIT";
  status: TransactionStatus;
  createdAt?: string;
  createdAtLabel: string;
  logo?: string;
  metadata?: Record<string, string>;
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

export interface VirtualAccountInfo {
  bankName: string;
  accountNumber: string;
  accountName: string;
  feeNgn: Money;
}

export interface FundWalletArgs {
  amount: Money;
}

export interface FundWalletResult {
  reference: string;
  amount: Money;
  fee: Money;
  netAmount: Money;
  status: TransactionStatus;
}

export interface BankAccountResolution {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export interface UserLookupResult {
  username: string;
  fullName: string;
}

export interface P2pTransferArgs {
  recipient: string;
  amount: Money;
  note?: string;
}

export interface P2pTransferResult {
  reference: string;
  recipientUsername: string;
  recipientName: string;
  amount: Money;
  status: TransactionStatus;
}
