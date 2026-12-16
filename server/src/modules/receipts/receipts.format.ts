import type {
  TransactionCategory,
  TransactionStatus,
} from '../../generated/prisma/client';

export const CATEGORY_LABELS: Record<TransactionCategory, string> = {
  DEPOSIT: 'Wallet funding',
  WITHDRAWAL: 'Withdrawal',
  P2P: 'Transfer',
  BILLS: 'Bill payment',
  GIFTCARD: 'Gift card',
  ESIM: 'eSIM',
  FLIGHT: 'Flight',
  CARD: 'Virtual card',
  CRYPTO: 'Crypto',
  REFERRAL: 'Referral bonus',
  ADJUSTMENT: 'Adjustment',
};

export const STATUS_LABELS: Record<TransactionStatus, string> = {
  PENDING: 'Pending',
  PENDING_MANUAL_PAYOUT: 'Pending approval',
  PROCESSING: 'Processing',
  SUCCESS: 'Successful',
  FAILED: 'Failed',
  REFUNDED: 'Refunded',
};

/** "1500.00" gives "NGN 1,500.00". Works on the money string, never on a number. */
export function formatNgn(amount: string): string {
  const [whole = '0', fraction] = amount.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `NGN ${grouped}${fraction ? `.${fraction}` : ''}`;
}

const lagos = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** "16 Dec 2026, 14:05 WAT": the business day is Africa/Lagos. */
export function formatLagos(date: Date): string {
  return `${lagos.format(date)} WAT`;
}
