import { z } from 'zod';
import { Prisma } from '../../generated/prisma/client';

const FIAT = /^\d{1,16}(\.\d{1,2})?$/;
const CRYPTO = /^\d{1,16}(\.\d{1,8})?$/;

function decimalString(pattern: RegExp, hint: string) {
  return z
    .string({ error: 'Send money as a decimal string, for example "1500.00"' })
    .trim()
    .regex(pattern, hint)
    .transform((value) => new Prisma.Decimal(value))
    .refine((value) => value.gt(0), 'Amount must be greater than zero');
}

/** Naira or dollars from a request: a positive decimal string with at most 2 decimals. */
export const moneySchema = decimalString(
  FIAT,
  'Use a valid amount with at most 2 decimal places'
);

/** Crypto from a request: a positive decimal string with at most 8 decimals. */
export const cryptoAmountSchema = decimalString(
  CRYPTO,
  'Use a valid amount with at most 8 decimal places'
);

/** The only way money goes into a JSON response. Rounds half up. */
export function toMoneyString(value: Prisma.Decimal | string, dp = 2): string {
  const out = new Prisma.Decimal(value).toFixed(
    dp,
    Prisma.Decimal.ROUND_HALF_UP
  );
  return /^-0(\.0+)?$/.test(out) ? out.slice(1) : out;
}
