import type { Money } from "./common";
import type { TransactionStatus } from "./wallet";

export type BillService = "electricity" | "cable" | "betting";
export type BillHistoryService = BillService | "exam-pins" | "intl-airtime";

export interface BillVerification {
  customerName: string;
  providerName: string;
  customerId: string;
  meta?: string;
  currentPlanId?: string;
}

export interface BillVerifyArgs {
  service: BillService;
  provider: string;
  customerId: string;
}

/* ---------- TV & Cable ---------- */

export interface CablePlan {
  id: string;
  name: string;
  meta: string;
  priceNgn: Money;
  popular?: boolean;
}

export interface CableProvider {
  id: string;
  name: string;
  short: string;
  mark: string;
  tag: string;
  identifierLabel: string;
  placeholder: string;
  help: string;
  plans: CablePlan[];
}

export interface SavedCableAccount {
  id: string;
  providerId: string;
  label: string;
  customerId: string;
  meta?: string;
}

/* ---------- Electricity ---------- */

export interface ElectricityDisco {
  id: string;
  name: string;
  short: string;
  mark: string;
  tag: string;
  placeholder: string;
  address: string;
  band: string;
  rateNgnPerKwh: number;
  popular?: boolean;
}

export type MeterType = "prepaid" | "postpaid";

export interface SavedMeter {
  id: string;
  discoId: string;
  label: string;
  meterNumber: string;
  meterType: MeterType;
}

/* ---------- Betting ---------- */

export interface BettingPlatform {
  id: string;
  name: string;
  short: string;
  mark: string;
  tag: string;
  identifierLabel: string;
  placeholder: string;
  help: string;
}

export interface SavedBettingAccount {
  id: string;
  platformId: string;
  label: string;
  customerId: string;
}

/* ---------- Payment ---------- */

export type PayUtilityArgs =
  | {
      service: "electricity";
      provider: string;
      providerName: string;
      customerId: string;
      customerName: string;
      meterType: MeterType;
      amountNgn: Money;
    }
  | {
      service: "cable";
      provider: string;
      providerName: string;
      customerId: string;
      customerName: string;
      planId: string;
      planName: string;
      months: number;
      amountNgn: Money;
    }
  | {
      service: "betting";
      provider: string;
      providerName: string;
      customerId: string;
      customerName: string;
      accountName: string;
      amountNgn: Money;
    };

export interface UtilityReceipt {
  reference: string;
  service: BillService;
  provider: string;
  providerName: string;
  customerId: string;
  customerName: string;
  amountNgn: Money;
  status: TransactionStatus;
  message: string;
  dateLabel: string;
  /* cable */
  planName?: string;
  months?: number;
  watchUntilLabel?: string;
  /* electricity */
  meterType?: MeterType;
  token?: string;
  units?: string;
  /* betting */
  accountName?: string;
}

/* ---------- Exam PINs ---------- */

export interface ExamBoard {
  id: string;
  name: string;
  shortName: string;
  description: string;
  priceNgn: Money;
  turnaround: string;
  mark: string;
  gradientClass: string;
}

export interface BuyExamPinsArgs {
  boardId: string;
  quantity: number;
  phone?: string;
}

export interface BillPin {
  pin: string;
  serial: string;
}

export interface ExamPinReceipt {
  reference: string;
  boardId: string;
  boardName: string;
  quantity: number;
  unitPriceNgn: Money;
  totalNgn: Money;
  status: TransactionStatus;
  pins: BillPin[];
  dateLabel: string;
}

/* ---------- International Airtime ---------- */

export interface IntlCarrier {
  id: string;
  name: string;
}

export interface IntlDestination {
  id: string;
  country: string;
  flag: string;
  mark: string;
  gradientClass: string;
  currency: string;
  dialCode: string;
  rateNgnPerUnit: Money;
  minAmount: number;
  maxAmount: number;
  quickAmounts: number[];
  placeholder: string;
  samplePhone?: string;
  carriers: IntlCarrier[];
}

export interface BuyIntlAirtimeArgs {
  destinationId: string;
  carrierId: string;
  phone: string;
  amountLocal: number;
}

export interface IntlAirtimeReceipt {
  reference: string;
  destinationId: string;
  country: string;
  currency: string;
  carrier: string;
  phone: string;
  amountLocal: number;
  amountNgn: Money;
  rateNgnPerUnit: Money;
  status: TransactionStatus;
  dateLabel: string;
}

/* ---------- Shared history ---------- */

export interface BillDetailRow {
  label: string;
  value: string;
}

export interface BillHistoryRecord {
  id: string;
  reference: string;
  service: BillHistoryService;
  title: string;
  subtitle: string;
  amountNgn: Money;
  dateLabel: string;
  createdAt: string;
  status: TransactionStatus;
  details: BillDetailRow[];
  token?: string;
  pins?: BillPin[];
  retryHref?: string;
  refundReason?: string;
}
