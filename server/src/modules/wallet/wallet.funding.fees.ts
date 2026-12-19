import { Prisma } from '../../generated/prisma/client';
import { ZERO } from './wallet.ledger';
import type { FundingFeeRule } from './wallet.settings';

export const DEDICATED_CHANNEL = 'dedicated_nuban';

/**
 * What a user pays to put money in. Over a dedicated account it is a flat fee; over any other
 * channel it is a rate plus an optional flat part, capped. Rounded UP to the kobo: a pass-through
 * fee must never be rounded below what was charged. The fee is a setting, not code.
 */
export function fundingFee(args: {
  amount: Prisma.Decimal;
  channel: string;
  rule: FundingFeeRule;
  dedicatedFee: Prisma.Decimal;
}): Prisma.Decimal {
  if (args.channel === DEDICATED_CHANNEL) return args.dedicatedFee;
  const { rate, flatNgn, flatWaivedBelowNgn, capNgn } = args.rule;
  const flat = args.amount.gte(flatWaivedBelowNgn) ? flatNgn : ZERO;
  const raw = args.amount.mul(rate).add(flat);
  return Prisma.Decimal.min(raw, capNgn).toDecimalPlaces(
    2,
    Prisma.Decimal.ROUND_UP
  );
}
