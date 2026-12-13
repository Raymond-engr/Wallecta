"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, ShieldAlert } from "lucide-react";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";

/**
 * Displays live Tier 2 KYC readiness for crypto trading from authSlice.
 */
export function SecurityKyc() {
  const kycTier = useAppSelector((state) => state.auth.user?.kycTier ?? 0);
  const isTier2Verified = kycTier >= 2;

  return (
    <section aria-labelledby="crypto-security-kyc" className={cn(card, "p-4 text-navy")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="crypto-security-kyc" className="text-sm font-bold text-navy">
          Security &amp; KYC
        </h2>
        {isTier2Verified ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-0.5 text-[11px] font-semibold text-success-strong">
            <Check className="size-3" aria-hidden /> Tier 2 Verified
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-warning/15 px-2.5 py-0.5 text-[11px] font-semibold text-navy">
            <ShieldAlert className="size-3 text-warning" aria-hidden /> Tier {kycTier} Account
          </span>
        )}
      </div>

      <div className="mt-2.5 flex items-center gap-3">
        <Image
          src="/images/dashboard/kyc-shield.png"
          alt=""
          width={48}
          height={51}
          className="h-12 w-auto shrink-0 select-none object-contain"
        />
        <p className="text-xs leading-relaxed text-navy/75">
          {isTier2Verified
            ? "Your account is Tier 2 verified for NGN crypto buy and sell up to ₦5,000,000 daily."
            : "Crypto buy and sell requires Tier 2 KYC verification (Government ID and selfie check)."}
        </p>
      </div>

      {!isTier2Verified && (
        <Link
          href="/kyc"
          className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-xl border border-brand/25 bg-surface px-3.5 text-xs font-bold text-brand transition-colors hover:bg-brand/10"
        >
          Upgrade to Tier 2 <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      )}
    </section>
  );
}
