import type { Money } from "./common";

export type VirtualCardCurrency = "USD" | "NGN";
export type VirtualCardStatus = "ACTIVE" | "FROZEN";
export type VirtualCardActivityStatus = "COMPLETED" | "DECLINED";

export interface VirtualCardActivity {
  id: string;
  merchant: string;
  meta: string;
  amount: Money;
  direction: "CREDIT" | "DEBIT";
  status: VirtualCardActivityStatus;
}

export interface VirtualCard {
  id: string;
  name: string;
  currency: VirtualCardCurrency;
  balance: Money;
  last4: string;
  expiry: string;
  holder: string;
  status: VirtualCardStatus;
  freezeReason: string | null;
  rateLabel: string;
  rateNgnPerUnit: Money;
  quickAmounts: Money[];
  ledger: VirtualCardActivity[];
}

export interface FundVirtualCardArgs {
  cardId: string;
  amount: Money;
  idempotencyKey: string;
}

export interface FundVirtualCardReceipt {
  card: VirtualCard;
  amount: Money;
  amountNgn: Money;
  walletBalanceNgn: Money;
  reference: string;
  status: "SUCCESS";
}

export interface SetCardFrozenArgs {
  cardId: string;
  frozen: boolean;
}

export interface CardSensitiveDetails {
  cardId: string;
  number: string;
  expiry: string;
  cvv: string;
  holder: string;
}
