import type {
  LedgerCategory,
  TransactionCategory,
  TransactionStatus,
} from '../../generated/prisma/client';
import type { SpendBucket } from './wallet.types';

/** Spend order per category (decisions D-01 and D-13). `BONUS` is only used when the caller sets `useBonus`. */
export const SPEND_ORDER: Record<TransactionCategory, SpendBucket[]> = {
  BILLS: ['BONUS', 'RESTRICTED', 'AVAILABLE'],
  ESIM: ['BONUS', 'RESTRICTED', 'AVAILABLE'],
  FLIGHT: ['BONUS', 'RESTRICTED', 'AVAILABLE'],
  WITHDRAWAL: ['AVAILABLE'],
  P2P: ['AVAILABLE'],
  GIFTCARD: ['AVAILABLE'],
  CRYPTO: ['AVAILABLE'],
  CARD: ['AVAILABLE'],
  DEPOSIT: ['AVAILABLE'],
  REFERRAL: ['AVAILABLE'],
  // A debit adjustment with no bucket named (the review account reset) takes card money first, then withdrawable money. Bonus is never touched.
  ADJUSTMENT: ['RESTRICTED', 'AVAILABLE'],
};

/** A debit in these categories is a purchase: profitSpread = amount + fee - cost. */
export const PURCHASE_CATEGORIES: readonly TransactionCategory[] = [
  'BILLS',
  'ESIM',
  'FLIGHT',
  'GIFTCARD',
  'CARD',
  'CRYPTO',
];

/** A successful transaction in these categories earns the referrer a bonus. */
export const MARGIN_CATEGORIES: readonly TransactionCategory[] = [
  'BILLS',
  'ESIM',
  'GIFTCARD',
  'FLIGHT',
];

/** Money a user sends out counts against the daily limit. */
export const OUTFLOW_CATEGORIES: readonly TransactionCategory[] = [
  ...PURCHASE_CATEGORIES,
  'WITHDRAWAL',
  'P2P',
];

export const FINAL_STATUSES: readonly TransactionStatus[] = [
  'SUCCESS',
  'FAILED',
  'REFUNDED',
];

export const OPEN_STATUSES: readonly TransactionStatus[] = [
  'PENDING',
  'PROCESSING',
  'PENDING_MANUAL_PAYOUT',
];

/** Paystack channels whose money is withdrawable. Anything else (card, Apple Pay, QR) is spend-only. */
export const WITHDRAWABLE_CHANNELS: readonly string[] = [
  'bank',
  'bank_transfer',
  'ussd',
  'dedicated_nuban',
];

export const DAY_MS = 24 * 60 * 60 * 1000;
/** Africa/Lagos is UTC+1 all year (no daylight saving). */
const LAGOS_OFFSET_MS = 60 * 60 * 1000;

/** Midnight, Africa/Lagos, of the day `now` falls in. */
export function startOfLagosDay(now: Date = new Date()): Date {
  const shifted = now.getTime() + LAGOS_OFFSET_MS;
  return new Date(Math.floor(shifted / DAY_MS) * DAY_MS - LAGOS_OFFSET_MS);
}

/** Wait before re-asking the vendor, by how many times we asked. */
export const REQUERY_BACKOFF_MS = [30_000, 60_000, 120_000, 300_000, 900_000];
export const REQUERY_FIRST_MS = 30_000;
export const REVIEW_AFTER_MS = DAY_MS;
export const STALE_PENDING_MS = 5 * 60 * 1000;

export function nextRequeryDelay(requeryCount: number): number {
  return (
    REQUERY_BACKOFF_MS[Math.min(requeryCount, REQUERY_BACKOFF_MS.length - 1)] ??
    900_000
  );
}

/** Deterministic ledger key (ARCHITECTURE section 6): `<operation>:<transactionId>:<bucket>:<direction>`. */
export const ledgerKey = (
  operation: string,
  transactionId: string,
  bucket: string,
  direction: 'CREDIT' | 'DEBIT'
): string => `${operation}:${transactionId}:${bucket}:${direction}`;

export const LEDGER_CATEGORY_OF: Partial<
  Record<TransactionCategory, LedgerCategory>
> = {
  DEPOSIT: 'DEPOSIT',
  WITHDRAWAL: 'WITHDRAWAL',
  P2P: 'P2P',
  REFERRAL: 'REFERRAL_BONUS',
  ADJUSTMENT: 'ADJUSTMENT',
};
