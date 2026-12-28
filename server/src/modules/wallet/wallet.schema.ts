import { z } from 'zod';
import { moneySchema } from '../../common/utils/money';
import { paginationSchema } from '../../common/utils/pagination';

const CATEGORIES = [
  'DEPOSIT',
  'WITHDRAWAL',
  'P2P',
  'BILLS',
  'GIFTCARD',
  'ESIM',
  'FLIGHT',
  'CARD',
  'CRYPTO',
  'REFERRAL',
  'ADJUSTMENT',
] as const;
const STATUSES = [
  'PENDING',
  'PENDING_MANUAL_PAYOUT',
  'PROCESSING',
  'SUCCESS',
  'FAILED',
  'REFUNDED',
] as const;

const bankCode = z
  .string()
  .trim()
  .regex(/^\d{3,6}$/, 'Use the bank code');
const accountNumber = z
  .string()
  .trim()
  .regex(/^\d{10}$/, 'A bank account number has 10 digits');

export const listTransactionsQuery = paginationSchema.extend({
  category: z.enum(CATEGORIES).optional(),
  status: z.enum(STATUSES).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const idParams = z.object({ id: z.uuid() });

export const fundInitializeBody = z.object({
  amount: moneySchema,
  callbackUrl: z.url().max(500).optional(),
});

export const fundVerifyQuery = z.object({
  reference: z.string().trim().min(1).max(100),
});

export const resolveAccountBody = z.object({ bankCode, accountNumber });

export const withdrawBody = z.object({
  amount: moneySchema,
  bankCode,
  accountNumber,
});

export const p2pBody = z.object({
  /** A username (with or without @) or an email address. */
  to: z.string().trim().min(2).max(254),
  amount: moneySchema,
  note: z.string().trim().max(100).optional(),
});

const reason = z.string().trim().min(3).max(300);

export const adminListQuery = paginationSchema.extend({
  category: z.enum(CATEGORIES).optional(),
  status: z.enum(STATUSES).optional(),
  needsReview: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  userId: z.uuid().optional(),
  reference: z.string().trim().max(100).optional(),
});

export const adminReasonBody = z.object({ reason });

export const adjustmentBody = z.object({
  userId: z.uuid(),
  direction: z.enum(['CREDIT', 'DEBIT']),
  bucket: z.enum(['AVAILABLE', 'RESTRICTED', 'BONUS']).default('AVAILABLE'),
  amount: moneySchema,
  reason,
});
