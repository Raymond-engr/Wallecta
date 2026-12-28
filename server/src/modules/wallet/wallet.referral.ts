import { newReference } from '../../common/utils/reference';
import type { Tx } from '../../config/prisma';
import {
  Prisma,
  type Transaction,
  type Wallet,
} from '../../generated/prisma/client';
import { MARGIN_CATEGORIES, ledgerKey } from './wallet.constants';
import { getReferrerId, getUserFacts } from './wallet.accounts';
import { postLegs, ZERO } from './wallet.ledger';
import { createRow } from './wallet.rows';
import { getReferralRate } from './wallet.settings';

export type ReferralPlan = { referrerId: string; rate: Prisma.Decimal };

/**
 * Who would earn a bonus if this transaction succeeds with this margin, decided BEFORE any lock is
 * taken so both wallets can be locked together, lowest id first.
 */
export async function planReferral(
  t: Transaction,
  profit: Prisma.Decimal
): Promise<ReferralPlan | null> {
  if (!MARGIN_CATEGORIES.includes(t.category) || profit.lte(0)) return null;
  const facts = await getUserFacts(t.userId);
  if (!facts) return null;
  const referrerId = await getReferrerId(facts);
  if (!referrerId) return null;
  const rate = await getReferralRate();
  return rate.gt(0) ? { referrerId, rate } : null;
}

/** Rounds down to the kobo: the platform never pays a fraction it did not earn. */
export const referralAmount = (
  profit: Prisma.Decimal,
  rate: Prisma.Decimal
): Prisma.Decimal =>
  Prisma.Decimal.max(profit, ZERO)
    .mul(rate)
    .toDecimalPlaces(2, Prisma.Decimal.ROUND_DOWN);

/**
 * Credits the referrer's BONUS bucket, once per source transaction: the transaction key
 * `referral:<id>` is unique per user and the ledger key is deterministic. Bonus is spend-only.
 */
export async function creditReferral(
  db: Tx,
  args: {
    source: Transaction;
    profit: Prisma.Decimal;
    plan: ReferralPlan;
    referrerWallet: Wallet;
  }
): Promise<Transaction | null> {
  const amount = referralAmount(args.profit, args.plan.rate);
  if (amount.lte(0)) return null;
  const row = await createRow(db, {
    input: {
      userId: args.plan.referrerId,
      category: 'REFERRAL',
      amount,
      reference: newReference(),
      idempotencyKey: `referral:${args.source.id}`,
      metadata: { sourceReference: args.source.reference },
    },
    direction: 'CREDIT',
    status: 'SUCCESS',
    settled: true,
  });
  await postLegs(db, args.referrerWallet, row.id, [
    {
      bucket: 'BONUS',
      direction: 'CREDIT',
      amount,
      category: 'REFERRAL_BONUS',
      key: ledgerKey('referral', args.source.id, 'BONUS', 'CREDIT'),
      description: `Referral bonus for ${args.source.reference}`,
    },
  ]);
  return row;
}
