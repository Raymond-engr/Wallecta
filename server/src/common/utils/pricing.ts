import { z } from 'zod';
import { logger } from '../../config/logger';
import { prisma } from '../../config/prisma';
import { Prisma } from '../../generated/prisma/client';
import { AppError } from '../errors';

// Decision D-25. Rates, spreads and markups are admin-editable SystemSetting rows. A service
// reads them here, uses the value, and stores the `snapshot` on the quote and the transaction
// (`pricingSnapshot`), so editing a rate later never changes history.
//
//   pricing.fx.<PAIR>            { rate, spreadPercent }
//   pricing.markups.<category>   { type: 'FLAT' | 'PERCENT', value, cap? }
//
// Numbers are decimal strings (decision D-06), never JSON numbers. Unlike `getSetting`, a
// missing or malformed row is an error, not a fallback: charging a guessed rate loses money.

const CACHE_MS = 60_000;

export const FX_PAIRS = ['USD_NGN', 'GBP_NGN', 'EUR_NGN'] as const;
export type FxPair = (typeof FX_PAIRS)[number];

const decimalString = z
  .string()
  .regex(/^\d{1,12}(\.\d{1,6})?$/, 'must be a decimal string such as "1500.00"')
  .transform((value) => new Prisma.Decimal(value));

/** `pricing.fx.<PAIR>`: NGN per one unit of the foreign currency, and the spread in percent (2 means 2%). */
export const fxSettingSchema = z.object({
  rate: decimalString.refine((value) => value.gt(0), 'must be greater than 0'),
  spreadPercent: decimalString.refine(
    (value) => value.lte(100),
    'must be at most 100'
  ),
});

/**
 * `pricing.markups.<category>`. FLAT: `value` is NGN. PERCENT: `value` is percentage points
 * (15 means 15%). `cap` is the most NGN the markup can reach.
 */
export const markupSettingSchema = z.object({
  type: z.enum(['FLAT', 'PERCENT']),
  value: decimalString,
  cap: decimalString.optional(),
});

export type FxSnapshot = {
  pair: FxPair;
  rate: string;
  spreadPercent: string;
  /** The rate charged to the customer: rate plus the spread, 2 decimals. */
  effectiveRate: string;
  /** When the values were read from SystemSetting (cached reads keep the original time). */
  readAt: string;
};

export type MarkupSnapshot = {
  category: string;
  type: 'FLAT' | 'PERCENT';
  value: string;
  cap: string | null;
  readAt: string;
};

export type Priced<S> = { value: Prisma.Decimal; snapshot: S };

export const fxSettingKey = (pair: FxPair) => `pricing.fx.${pair}`;
export const markupSettingKey = (category: string) =>
  `pricing.markups.${category}`;

type Entry<T> = { data: T; readAt: Date };
const cache = new Map<string, { entry: Entry<unknown>; expiresAt: number }>();

export function clearPricingCache(): void {
  cache.clear();
}

async function load<T>(key: string, schema: z.ZodType<T>): Promise<Entry<T>> {
  const hit = cache.get(key);
  if (hit && hit.expiresAt > Date.now()) return hit.entry as Entry<T>;

  const row = await prisma.systemSetting.findUnique({ where: { key } });
  const parsed = schema.safeParse(row?.value);
  if (!row || !parsed.success) {
    // Names the key and the rule, never the value. The caller gets no detail.
    logger.error('Pricing setting is missing or invalid', {
      key,
      problem: !row
        ? 'not set'
        : parsed.error?.issues
            .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
            .join('; '),
    });
    throw new AppError('INTERNAL_ERROR', 'Pricing is temporarily unavailable');
  }
  // Only good values are cached, so fixing a bad setting takes effect on the next call.
  const entry = { data: parsed.data, readAt: new Date() };
  cache.set(key, { entry, expiresAt: Date.now() + CACHE_MS });
  return entry;
}

const money = (value: Prisma.Decimal) =>
  value.toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

/**
 * The rate to charge for a pair. `value` is NGN per one unit of the foreign currency with the
 * spread added: rate x (1 + spreadPercent / 100), rounded half up to 2 decimals. The snapshot
 * holds the plain rate and spread too, for a caller that needs the other side of a trade.
 */
export async function getFxRate(pair: FxPair): Promise<Priced<FxSnapshot>> {
  const { data, readAt } = await load(fxSettingKey(pair), fxSettingSchema);
  const value = money(
    data.rate.times(new Prisma.Decimal(100).plus(data.spreadPercent)).div(100)
  );
  return {
    value,
    snapshot: {
      pair,
      rate: data.rate.toFixed(),
      spreadPercent: data.spreadPercent.toFixed(),
      effectiveRate: value.toFixed(2),
      readAt: readAt.toISOString(),
    },
  };
}

/**
 * The configured markup for a category (for example `esim`). `value` is the setting's number:
 * NGN for FLAT, percentage points for PERCENT. Turn it into naira with `applyMarkup`.
 */
export async function getMarkup(
  category: string
): Promise<Priced<MarkupSnapshot>> {
  if (!/^[a-z][a-z0-9_]*$/.test(category)) {
    throw new AppError('INTERNAL_ERROR', 'Invalid pricing category');
  }
  const { data, readAt } = await load(
    markupSettingKey(category),
    markupSettingSchema
  );
  return {
    value: data.value,
    snapshot: {
      category,
      type: data.type,
      value: data.value.toFixed(),
      cap: data.cap ? data.cap.toFixed() : null,
      readAt: readAt.toISOString(),
    },
  };
}

/**
 * The markup in naira for a base price: FLAT gives `value`, PERCENT gives `base x value / 100`
 * (rounded half up to 2 decimals), and the cap, when there is one, is the most it can be.
 * Takes the snapshot from `getMarkup`, so the amount charged always matches what is stored.
 */
export function applyMarkup(
  base: Prisma.Decimal,
  snapshot: Pick<MarkupSnapshot, 'type' | 'value' | 'cap'>
): Prisma.Decimal {
  const value = new Prisma.Decimal(snapshot.value);
  const raw = snapshot.type === 'FLAT' ? value : base.times(value).div(100);
  const amount = money(raw);
  if (snapshot.cap === null) return amount;
  return Prisma.Decimal.min(amount, money(new Prisma.Decimal(snapshot.cap)));
}
