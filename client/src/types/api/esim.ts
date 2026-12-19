import type { Money } from "./common";
import type { TransactionStatus } from "./wallet";

export type EsimRegion =
  | "Africa"
  | "Asia"
  | "Europe"
  | "Middle East"
  | "North America"
  | "Oceania"
  | "South America";

export interface EsimPlan {
  id: string;
  dataLabel: string;
  dataGb: number;
  validityDays: number;
  priceNgn: Money;
  popular?: boolean;
}

export interface EsimDestination {
  id: string;
  code: string;
  name: string;
  region: EsimRegion;
  plans: EsimPlan[];
}

export interface EsimActivation {
  iccid: string;
  lpa: string;
  smdpAddress: string;
  activationCode: string;
  qrCodeUrl: string;
  oneTapInstallUrl: string;
}

export interface EsimOrderRecord {
  id: string;
  reference: string;
  destinationId: string;
  destinationCode: string;
  destinationName: string;
  region: EsimRegion;
  planId: string;
  dataGb: number;
  dataLabel: string;
  validityDays: number;
  amountNgn: Money;
  balanceAfterNgn?: Money;
  status: TransactionStatus;
  email: string;
  dateLabel: string;
  createdAt: string;
  expiresAt: string;
  activeUntilLabel: string;
  activation?: EsimActivation;
  refundReason?: string;
}

export interface EsimPurchaseArgs {
  destinationId: string;
  planId: string;
  email: string;
}

export interface EsimPurchaseReceipt {
  order: EsimOrderRecord;
  activation: EsimActivation;
  reference: string;
  amountNgn: Money;
  balanceAfterNgn: Money;
  status: TransactionStatus;
  dateLabel: string;
}

export interface EsimTopupArgs {
  orderId: string;
  planId: string;
}

export interface EsimTopupReceipt {
  order: EsimOrderRecord;
  reference: string;
  amountNgn: Money;
  balanceAfterNgn: Money;
  status: TransactionStatus;
  dateLabel: string;
  addedDataLabel: string;
  addedDataGb: number;
  addedDays: number;
  previousDataGb: number;
  newDataGb: number;
  newDataLabel: string;
  newExpiresAt: string;
  newActiveUntilLabel: string;
}
