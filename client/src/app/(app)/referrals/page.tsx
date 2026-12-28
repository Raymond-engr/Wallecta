import type { Metadata } from "next";
import { ReferralActivity } from "@/components/referrals/referral-activity";
import { ReferralHeader } from "@/components/referrals/referral-header";
import { ReferralLink } from "@/components/referrals/referral-link";
import { ReferralStats } from "@/components/referrals/referral-stats";
import { ReferralSteps } from "@/components/referrals/referral-steps";
import { Rewards } from "@/components/referrals/rewards";

export const metadata: Metadata = { title: "Referrals" };

/** Figma 76:1636. Spacing: header flush with stats, stats to link row 26px, link row to rewards 16px. Single centered column. */
export default function ReferralsPage() {
  return (
    <div className="flex flex-col gap-[26px]">
      <div>
        <ReferralHeader />
        <ReferralStats />
      </div>
      <div className="flex flex-col gap-4">
        <ReferralLink />
        <ReferralSteps />
        <Rewards />
        <ReferralActivity />
      </div>
    </div>
  );
}
