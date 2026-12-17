"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight, ShieldCheck, Wallet } from "lucide-react";
import { mapApiStatus, StatusBadge } from "@/components/app/status-badge";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useGetTransactionsQuery } from "@/store/api/walletApi";
import { useAppSelector } from "@/store/hooks";

type KycStatusStripProps = {
  /** Optional override for KYC tier completion; defaults to Redux auth state. */
  kycComplete?: boolean;
};

/**
 * Compact strip below the balance card. When KYC is incomplete, alternates between
 * the Tier 3 KYC prompt and the latest transaction; once complete, shows the latest transaction.
 */
export function KycStatusStrip({ kycComplete: kycCompleteProp }: KycStatusStripProps) {
  const user = useAppSelector((s) => s.auth.user);
  const kycComplete = kycCompleteProp ?? (user ? user.kycTier >= 2 : false);

  const { data: txResponse } = useGetTransactionsQuery({ page: 1, limit: 3 });
  const latestTx = txResponse?.data[0];

  const [activeSlide, setActiveSlide] = useState<"kyc" | "tx">(kycComplete ? "tx" : "kyc");
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (kycComplete || paused) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev === "kyc" ? "tx" : "kyc"));
    }, 4500);
    return () => clearInterval(timer);
  }, [kycComplete, paused]);

  const showKyc = !kycComplete && activeSlide === "kyc";
  const txAmount = latestTx
    ? `${latestTx.direction === "DEBIT" ? "-" : "+"}${formatNaira(latestTx.amount)}`
    : "-₦5,000.00";
  const txStatus = latestTx ? mapApiStatus(latestTx.status) : "Completed";

  return (
    <section
      aria-label={showKyc ? "KYC Verification" : "Latest Transaction"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="rounded-2xl border border-brand/15 bg-surface px-3.5 py-2.5 transition-colors"
    >
      <div className="flex h-[42px] items-center">
        {showKyc ? (
          <div className="flex w-full items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand text-white">
                <ShieldCheck className="size-4" strokeWidth={2} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold leading-tight text-navy">Complete Tier 3 KYC</p>
                <p className="truncate text-xs leading-tight text-navy/70">Unlock higher limits &amp; better rates</p>
              </div>
            </div>
            <Link
              href="/settings?section=account"
              className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-brand px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-brand-hover"
            >
              Verify <ChevronRight className="size-3" aria-hidden />
            </Link>
          </div>
        ) : (
          <Link href="/transactions" className="flex w-full items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {latestTx?.logo ? (
                <Image
                  src={latestTx.logo}
                  alt=""
                  width={32}
                  height={32}
                  className="size-8 shrink-0 rounded-xl"
                />
              ) : (
                <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
                  <Wallet className="size-4" strokeWidth={1.8} aria-hidden />
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-xs font-bold leading-tight text-navy">
                  {latestTx?.title ?? "Spotify Gift Card"}
                </p>
                <p className="truncate text-xs leading-tight text-navy/70">
                  {latestTx?.categoryLabel ?? "Gift Cards"} &bull; {latestTx?.createdAtLabel ?? "2 hours ago"}
                </p>
              </div>
            </div>
            <div className="shrink-0 text-right">
              <p className="font-amount text-xs font-bold leading-tight tabular-nums text-ink-strong">
                {txAmount}
              </p>
              <div className="mt-0.5">
                <StatusBadge status={txStatus} />
              </div>
            </div>
          </Link>
        )}
      </div>

      {!kycComplete && (
        <div className="mt-2 flex items-center justify-center gap-1.5" role="tablist" aria-label="Status strip slides">
          {(["kyc", "tx"] as const).map((slide) => (
            <button
              key={slide}
              type="button"
              role="tab"
              aria-selected={activeSlide === slide}
              aria-label={slide === "kyc" ? "Show KYC prompt" : "Show latest transaction"}
              onClick={() => setActiveSlide(slide)}
              className={cn(
                "h-1.5 rounded-full transition-all",
                activeSlide === slide ? "w-4 bg-brand" : "w-1.5 bg-navy/20 hover:bg-navy/35",
              )}
            />
          ))}
        </div>
      )}
    </section>
  );
}
