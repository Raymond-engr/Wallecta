import { z } from 'zod';
import { Prisma } from '../../generated/prisma/client';
import { getSetting } from '../../common/utils/settings';

const D = (value: string) => new Prisma.Decimal(value);
// Settings hold money as decimal strings (D-06). A JSON number is malformed, so the default applies.
const decimalText = z
  .string()
  .regex(/^\d{1,16}(\.\d{1,8})?$/, 'a decimal string such as "50.00"')
  .transform((v) => D(v));

/** The fee rule for money in over a gateway. PRD defaults: 1.5% capped at NGN 2,000 (rate and cap are settings). */
const fundingFee = z.object({
  rate: decimalText,
  flatNgn: decimalText,
  /** The flat part is waived below this amount, as Paystack does under NGN 2,500. */
  flatWaivedBelowNgn: decimalText,
  capNgn: decimalText,
});
export type FundingFeeRule = z.output<typeof fundingFee>;

const FUNDING_FEE_DEFAULT = {
  rate: '0.015',
  flatNgn: '0',
  flatWaivedBelowNgn: '2500',
  capNgn: '2000',
};

export async function getFundingFeeRule(): Promise<FundingFeeRule> {
  return getSetting(
    'wallet.funding.fee',
    fundingFee,
    fundingFee.parse(FUNDING_FEE_DEFAULT)
  );
}

const money = (key: string, fallback: string) => async () =>
  getSetting(key, decimalText, D(fallback));

/** Flat fee for money received into a dedicated account. */
export const getDedicatedFundingFee = money(
  'wallet.funding.dedicatedFeeNgn',
  '50'
);
export const getMinFunding = money('wallet.funding.minNgn', '100');
/** Flat fee a user pays to withdraw to a bank. */
export const getWithdrawalFee = money('wallet.withdrawal.feeNgn', '50');
export const getMinWithdrawal = money('wallet.withdrawal.minNgn', '100');
/** A withdrawal above this needs an Email OTP after the PIN. */
export const getWithdrawalOtpAbove = money(
  'wallet.withdrawal.otpAboveNgn',
  '50000'
);
/** Payouts above this wait for a person (`FEATURE_AUTO_BANK_PAYOUTS` also has to be on). */
export const getAutoPayoutLimit = money('wallet.autoPayoutLimitNgn', '200000');

const bonusRate = decimalText.refine((v) => v.lte(1), 'a rate between 0 and 1');
export const getReferralRate = () =>
  getSetting('referral.bonusRateOfMargin', bonusRate, D('0.2'));

const dailyLimits = z.record(z.string(), decimalText);
const LIMITS_DEFAULT = { '0': '50000', '1': '500000', '2': '5000000' };
export async function getDailyLimit(tier: number): Promise<Prisma.Decimal> {
  const limits = await getSetting(
    'kyc.dailyLimitsNgn',
    dailyLimits,
    dailyLimits.parse(LIMITS_DEFAULT)
  );
  return (
    limits[String(tier)] ??
    dailyLimits.parse(LIMITS_DEFAULT)[String(tier)] ??
    D('50000')
  );
}

/** Paystack's own transfer pricing plus the stamp duty on larger transfers (what a payout costs Wallecta). */
const payoutCost = z.object({
  tiers: z.array(
    z.object({ upToNgn: decimalText.nullable(), feeNgn: decimalText })
  ),
  stampDutyNgn: decimalText,
  stampDutyFromNgn: decimalText,
});
const PAYOUT_COST_DEFAULT = {
  tiers: [
    { upToNgn: '5000', feeNgn: '10' },
    { upToNgn: '50000', feeNgn: '25' },
    { upToNgn: null, feeNgn: '50' },
  ],
  stampDutyNgn: '50',
  stampDutyFromNgn: '10000',
};

export async function getPayoutCostRule() {
  return getSetting(
    'wallet.payout.cost',
    payoutCost,
    payoutCost.parse(PAYOUT_COST_DEFAULT)
  );
}
