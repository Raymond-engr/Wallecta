import type { Money } from "./common";
import type { TransactionStatus } from "./wallet";

export type AirtimeNetworkId = "mtn" | "airtel" | "glo" | "9mobile";

export interface DataPlanItem {
  id: string;
  network: AirtimeNetworkId;
  size: string;
  validity: string;
  priceNgn: Money;
  recent?: boolean;
}

export interface SavedPhoneBeneficiary {
  phone: string;
  label: string;
  network: AirtimeNetworkId;
}

export interface AirtimePurchaseRecord {
  id: string;
  kind: "airtime" | "data";
  date: string;
  network: AirtimeNetworkId;
  phone: string;
  amountNgn: Money;
  status: TransactionStatus;
}

export interface PayBillArgs {
  kind: "airtime" | "data";
  network: AirtimeNetworkId;
  phone: string;
  amountNgn?: Money;
  planId?: string;
}

export interface BillReceipt {
  reference: string;
  kind: "airtime" | "data";
  network: AirtimeNetworkId;
  phone: string;
  amountNgn: Money;
  status: TransactionStatus;
  message: string;
}

export type GiftCardBrandId =
  | "amazon"
  | "apple"
  | "steam"
  | "google-play"
  | "sephora"
  | "razer-gold"
  | "nike"
  | "xbox"
  | "amex"
  | "spotify";

export interface GiftCardRateItem {
  id: string;
  brandId: GiftCardBrandId;
  brandName: string;
  country: string;
  /** NGN per $1 USD (per FRONTEND_FIGMA_RECONCILIATION.md section 5, question 4). */
  userRateNgn: Money;
  buyRateNgn: Money;
  denominationsUsd: number[];
  minUsd: number;
  maxUsd: number;
  badge?: string;
}

export type GiftCardPayoutDestination = "WALLET" | "BANK";

export interface BuyGiftCardArgs {
  brandId: GiftCardBrandId;
  country: string;
  amountUsd: number;
}

export interface BuyGiftCardReceipt {
  orderId: string;
  reference: string;
  brandName: string;
  amountUsd: number;
  totalNgn: Money;
  ecode: string;
  pin?: string;
  status: TransactionStatus;
}

export interface SellGiftCardArgs {
  cardType: "ECODE";
  brandId: GiftCardBrandId;
  country: string;
  amountUsd: number;
  cardCode: string;
  payoutDestination: GiftCardPayoutDestination;
  bankCode?: string;
  accountNumber?: string;
}

export interface SellGiftCardReceipt {
  orderId: string;
  reference: string;
  brandName: string;
  amountUsd: number;
  payoutNgn: Money;
  payoutDestination: GiftCardPayoutDestination;
  status: TransactionStatus;
}

export interface GiftCardOrderRecord {
  id: string;
  side: "BUY" | "SELL";
  brandId: GiftCardBrandId;
  brandName: string;
  country: string;
  amountUsd: number;
  totalNgn: Money;
  payoutDestination?: GiftCardPayoutDestination;
  dateLabel: string;
  status: TransactionStatus;
}

export type CryptoAssetId = "USDT" | "USDC" | "BTC" | "SOL";
export type CryptoNetworkId = "TRC-20" | "BEP-20" | "Solana" | "Polygon" | "Bitcoin";
export type CryptoPayoutDestination = "WALLET" | "BANK";

export interface CryptoRateItem {
  asset: CryptoAssetId;
  name: string;
  networks: CryptoNetworkId[];
  /** NGN per 1 unit of crypto when buying. */
  buyRateNgn: Money;
  /** NGN per 1 unit of crypto when selling. */
  sellRateNgn: Money;
  minBuyNgn: number;
  maxBuyNgn: number;
  minSellAmount: number;
  maxSellAmount: number;
}

export interface BuyCryptoArgs {
  asset: CryptoAssetId;
  network: CryptoNetworkId;
  amountNgn: Money;
  walletAddress: string;
}

export interface BuyCryptoReceipt {
  orderId: string;
  reference: string;
  asset: CryptoAssetId;
  network: CryptoNetworkId;
  amountNgn: Money;
  estimatedCryptoAmount: string;
  walletAddress: string;
  txHash?: string;
  status: TransactionStatus;
}

export interface CryptoSellQuoteArgs {
  asset: CryptoAssetId;
  network: CryptoNetworkId;
  cryptoAmount: string;
}

export interface CryptoSellQuote {
  quoteId: string;
  asset: CryptoAssetId;
  network: CryptoNetworkId;
  cryptoAmount: string;
  rateNgn: Money;
  payoutNgn: Money;
  expiresAt: string;
  ttlSeconds: number;
}

export interface ConfirmCryptoSellArgs {
  quoteId: string;
  payoutDestination: CryptoPayoutDestination;
  bankCode?: string;
  accountNumber?: string;
}

export interface ConfirmCryptoSellReceipt {
  orderId: string;
  reference: string;
  asset: CryptoAssetId;
  network: CryptoNetworkId;
  cryptoAmount: string;
  payoutNgn: Money;
  payoutDestination: CryptoPayoutDestination;
  depositAddress: string;
  expiresAt: string;
  status: TransactionStatus;
}

export interface CryptoOrderRecord {
  id: string;
  side: "BUY" | "SELL";
  asset: CryptoAssetId;
  network: CryptoNetworkId;
  cryptoAmount: string;
  amountNgn: Money;
  payoutDestination?: CryptoPayoutDestination;
  dateLabel: string;
  status: TransactionStatus;
}
