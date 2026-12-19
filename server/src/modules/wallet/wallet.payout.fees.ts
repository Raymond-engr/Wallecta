import type { Prisma } from '../../generated/prisma/client';
import { ZERO } from './wallet.ledger';
import type { getPayoutCostRule } from './wallet.settings';

type Rule = Awaited<ReturnType<typeof getPayoutCostRule>>;

/** What a payout costs Wallecta: Paystack's tiered transfer fee plus the stamp duty on larger transfers. */
export function payoutCost(rule: Rule, amount: Prisma.Decimal): Prisma.Decimal {
  const tier = rule.tiers.find(
    (t) => t.upToNgn === null || amount.lte(t.upToNgn)
  );
  const stamp = amount.gte(rule.stampDutyFromNgn) ? rule.stampDutyNgn : ZERO;
  return (tier?.feeNgn ?? ZERO).add(stamp);
}
