import type { Money } from "./common";

export type ReferralActivityStatus = "SIGNED_UP" | "PENDING" | "REWARDED";

export interface ReferralActivityItem {
  id: string;
  /** Display name of the referred friend, e.g. "Adaeze O." */
  referredUser: string;
  dateLabel: string;
  status: ReferralActivityStatus;
  /** Bonus credited from this referral in NGN. "0.00" until the first transaction completes. */
  bonusEarned: Money;
}

/**
 * Stubbed referral contract until the backend publishes one. The lifetime earnings value is
 * intentionally omitted: the UI reads `bonusBalance` from `/wallet` so "Total Earned" always
 * matches the wallet and BalanceCard.
 */
export interface ReferralSummary {
  totalReferrals: number;
  successfulSignups: number;
  referralsThisWeek: number;
  signupsThisWeek: number;
  /** Bonus earned from referrals in the last 7 days, in NGN. */
  earnedThisWeek: Money;
  activity: ReferralActivityItem[];
}
