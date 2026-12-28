"use client";

import { Link2 } from "lucide-react";
import { ErrorFallback } from "@/components/app/state-notice";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useGetMeQuery } from "@/store/api/authApi";
import { useAppSelector } from "@/store/hooks";
import { CopyLinkButton } from "./copy-link-button";
import { iconBadge, panel } from "./styles";

const REFERRAL_BASE_URL = "https://wallecta.com/ref";

/** Figma 76:1843 (650x218). Icon beside the text from `sm`; the link field and Copy button wrap on narrow cards. */
export function ReferralLink() {
  const authUser = useAppSelector((state) => state.auth.user);
  const { data: meData, isLoading, isError, refetch } = useGetMeQuery();
  const referralCode = meData?.data.referralCode ?? authUser?.referralCode;
  const referralLink = referralCode ? `${REFERRAL_BASE_URL}/${referralCode}` : "";

  return (
    <section
      aria-labelledby="referral-link"
      className={cn(
        panel,
        "flex min-h-[218px] flex-col gap-5 p-6 sm:flex-row sm:items-start sm:gap-3.5 sm:pb-[34px] sm:pl-[33px] sm:pr-[33px] sm:pt-[31px]",
      )}
    >
      <span aria-hidden className={cn(iconBadge, "size-[102px] bg-brand/10")}>
        <Link2 className="size-12 text-brand" strokeWidth={1.25} />
      </span>
      <div className="min-w-0 flex-1 sm:pt-0.5">
        <h2 id="referral-link" className="text-[22px] font-semibold leading-[22px] text-navy">
          Your Referral Link
        </h2>
        <p className="mt-3 max-w-[460px] text-pretty text-base leading-[normal] text-navy/80">
          Share your unique link with friends. When they sign up and complete a bill, eSIM, gift card or flight, you
          earn 0.5% of the margin as bonus credit.
        </p>
        {isError && !referralLink ? (
          <ErrorFallback
            compact
            className="mt-5"
            title="Couldn’t load your referral link"
            onRetry={() => refetch()}
          />
        ) : (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Input
              readOnly
              aria-label="Your referral link"
              value={referralLink}
              placeholder={isLoading ? "Loading your link..." : "Referral link unavailable"}
              className="w-full min-w-0 text-ellipsis border-[0.5px] border-brand/10 bg-brand/5 px-[17px] text-xs font-semibold leading-[14px] text-navy/70 placeholder:text-navy/60 sm:w-auto sm:flex-1 sm:basis-[200px]"
            />
            <CopyLinkButton value={referralLink} disabled={isLoading || !referralLink} />
          </div>
        )}
      </div>
    </section>
  );
}
