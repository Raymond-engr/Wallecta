import { z } from 'zod';
import { AppError } from '../../common/errors';
import { Prisma } from '../../generated/prisma/client';
import type { ProviderOutcome } from '../types';
import type { VerifiedTransaction } from './types';

/** Paystack counts money in kobo. The naira Decimal is converted here and nowhere else. */
export function toKobo(amount: Prisma.Decimal): number {
  const kobo = amount.mul(100);
  if (!kobo.isInteger() || kobo.lte(0)) {
    throw new AppError(
      'INTERNAL_ERROR',
      'Amount is not a whole number of kobo'
    );
  }
  return kobo.toNumber();
}

export function fromKobo(value: unknown): Prisma.Decimal {
  const kobo = z.coerce
    .number()
    .finite()
    .parse(value ?? 0);
  return new Prisma.Decimal(kobo).div(100);
}

/**
 * Paystack transfer references: lowercase letters, digits, "-" and "_", 16 to 50 characters.
 * Our references are uppercase, so the transfer is sent under the lowercase form. Our alphabet
 * has no lowercase letters, so the mapping is one to one and a webhook maps straight back.
 */
const TRANSFER_REFERENCE = /^[a-z0-9_-]{16,50}$/;
export function toTransferReference(reference: string): string | undefined {
  const lower = reference.toLowerCase();
  return TRANSFER_REFERENCE.test(lower) ? lower : undefined;
}

const PAYMENT_STATUS: Record<string, VerifiedTransaction['status']> = {
  success: 'success',
  failed: 'failed',
  abandoned: 'abandoned',
  reversed: 'reversed',
};
export function toPaymentStatus(status: string): VerifiedTransaction['status'] {
  // ongoing, pending, processing, queued and anything new: not final.
  return PAYMENT_STATUS[status] ?? 'pending';
}

const TRANSFER_FAILED = new Set([
  'failed',
  'reversed',
  'rejected',
  'blocked',
  'abandoned',
]);

/**
 * Maps a Paystack transfer status. Only a status that means "no money will arrive" is `failed`.
 * `otp` means the account still asks for a human to approve transfers: it can never complete
 * unattended, so it is `pending` (it turns `abandoned` after a while) and reported by the caller.
 */
export function toTransferOutcome(
  status: string,
  transferCode?: string
): ProviderOutcome {
  const providerRef = transferCode;
  if (status === 'success') return { status: 'success', providerRef };
  if (TRANSFER_FAILED.has(status)) {
    return {
      status: 'failed',
      reason: `Paystack marked the transfer ${status}`,
      providerRef,
    };
  }
  return { status: 'pending', providerRef };
}

export const initializeResponse = z.object({
  data: z.object({
    authorization_url: z.string().min(1),
    access_code: z.string().min(1),
    reference: z.string().min(1),
  }),
});

export const verifyResponse = z.object({
  data: z.object({
    id: z.coerce.string(),
    status: z.string(),
    reference: z.string(),
    amount: z.coerce.number(),
    currency: z.string(),
    channel: z.string().nullish(),
    fees: z.coerce.number().nullish(),
    customer: z.object({ customer_code: z.string().nullish() }).nullish(),
    authorization: z
      .object({
        channel: z.string().nullish(),
        receiver_bank_account_number: z.string().nullish(),
      })
      .nullish(),
  }),
});

export const customerResponse = z.object({
  data: z.object({ customer_code: z.string().min(1) }),
});

export const dedicatedAccountResponse = z.object({
  data: z.object({
    bank: z.object({ name: z.string() }),
    account_name: z.string(),
    account_number: z.string(),
  }),
});

export const banksResponse = z.object({
  data: z.array(
    z.object({
      name: z.string(),
      code: z.string(),
      active: z.boolean().nullish(),
      is_deleted: z.boolean().nullish(),
    })
  ),
  meta: z.object({ next: z.string().nullish() }).nullish(),
});

export const resolveResponse = z.object({
  data: z.object({ account_name: z.string(), account_number: z.string() }),
});

export const recipientResponse = z.object({
  data: z.object({ recipient_code: z.string().min(1) }),
});

export const transferResponse = z.object({
  data: z.object({
    status: z.string(),
    transfer_code: z.string().nullish(),
  }),
});
