import { z } from 'zod';
import { moneySchema, toMoneyString } from '../../common/utils/money';
import { getSetting } from '../../common/utils/settings';
import { features } from '../../config/features';
import { Prisma } from '../../generated/prisma/client';

// What every client may know before anyone signs in. Nothing here is about a user, and nothing
// secret: the four capability flags and the two limits a form needs to validate itself.

// DECISIONS D-11: Tier 0 can fund up to NGN 50,000 a day. The row is `kyc.dailyLimitsNgn`.
const TIER0_FALLBACK = new Prisma.Decimal('50000.00');
// The least airtime the vendor sells. Confirm against the vendor; the bills module enforces its own check.
const MIN_AIRTIME_FALLBACK = new Prisma.Decimal('50.00');

const dailyLimitsSchema = z.object({ '0': moneySchema });

export type PublicConfig = {
  features: {
    dedicatedVirtualAccounts: boolean;
    autoBankPayouts: boolean;
    virtualCards: boolean;
    cryptoRamp: boolean;
  };
  limits: {
    /** Daily funding limit for an unverified (Tier 0) user, naira as a decimal string. */
    tier0DailyNgn: string;
    /** The smallest airtime purchase, naira as a decimal string. */
    minAirtimeNgn: string;
  };
};

export async function getPublicConfig(): Promise<PublicConfig> {
  const [dailyLimits, minAirtime] = await Promise.all([
    getSetting('kyc.dailyLimitsNgn', dailyLimitsSchema, {
      '0': TIER0_FALLBACK,
    }),
    getSetting('bills.minAirtimeNgn', moneySchema, MIN_AIRTIME_FALLBACK),
  ]);
  return {
    // Listed one by one on purpose: a flag added to `features` later is not public until it is added here.
    features: {
      dedicatedVirtualAccounts: features.dedicatedVirtualAccounts,
      autoBankPayouts: features.autoBankPayouts,
      virtualCards: features.virtualCards,
      cryptoRamp: features.cryptoRamp,
    },
    limits: {
      tier0DailyNgn: toMoneyString(dailyLimits['0']),
      minAirtimeNgn: toMoneyString(minAirtime),
    },
  };
}
