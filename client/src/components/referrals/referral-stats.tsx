"use client";

import { ArrowUp, Check } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useGetReferralSummaryQuery, useGetWalletQuery } from "@/store/api/walletApi";
import { iconBadge, innerCard, panel } from "./styles";

type Stat = {
  label: string;
  value: string | null;
  /** This week's gain. `bold` marks an amount, which the design sets semibold. */
  week: { text: string | null; bold?: boolean };
  /** Tint of the round badge behind the icon. */
  tint: string;
  icon: ReactNode;
  /** Optional pill beside the label, e.g. the spend-only hint on bonus credit. */
  note?: string;
  /** Spans both columns on mobile, then joins the three-column row from 840px. */
  wide?: boolean;
};

/**
 * Figma 76:1805 (1109x218). On mobile the cards form two columns, with "Total Earned" spanning the
 * full width; from 840px of panel width they sit in three compact columns, and use the design's
 * sizes from 1040px (the 36px value needs about 330px per card).
 *
 * Data comes from the stub referral endpoint plus the live wallet summary. "Total Earned" reads
 * `bonusBalance` so it always matches `/wallet` and `BalanceCard`.
 */
export function ReferralStats() {
  const { data, isLoading, isError, refetch } = useGetReferralSummaryQuery();
  const { data: walletData, isLoading: walletLoading } = useGetWalletQuery();
  const summary = data?.data;
  const bonusBalance = walletData?.data.bonusBalance;
  const loading = isLoading || walletLoading;

  const stats: Stat[] = [
    {
      label: "Total Referrals",
      value: summary ? summary.totalReferrals.toLocaleString("en-NG") : null,
      week: { text: summary ? summary.referralsThisWeek.toLocaleString("en-NG") : null },
      tint: "bg-brand/5",
      icon: <Image src="/images/referrals/user-group.svg" alt="" width={48} height={48} />,
    },
    {
      label: "Successful Signups",
      value: summary ? summary.successfulSignups.toLocaleString("en-NG") : null,
      week: { text: summary ? summary.signupsThisWeek.toLocaleString("en-NG") : null },
      tint: "bg-brand/5",
      icon: <Check className="size-12 text-brand" strokeWidth={1.25} aria-hidden />,
    },
    {
      label: "Total Earned",
      value: bonusBalance ? formatNaira(bonusBalance) : null,
      week: { text: summary ? formatNaira(summary.earnedThisWeek) : null, bold: true },
      tint: "bg-success/10",
      icon: <Image src="/images/referrals/money-bag.svg" alt="" width={48} height={48} />,
      note: "Spend-only",
      wide: true,
    },
  ];

  return (
    <section aria-labelledby="referral-stats" className={cn(panel, "@container p-5")}>
      <h2 id="referral-stats" className="sr-only">
        Your referral stats
      </h2>
      {isError ? (
        <div className="flex flex-col items-start gap-3 rounded-2xl bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-navy/70">We could not load your referral stats.</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="text-xs font-semibold text-brand hover:underline"
          >
            Try again
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 @min-[840px]:grid-cols-3 @min-[1040px]:gap-6">
          {stats.map(({ label, value, week, tint, icon, note, wide }) => (
            <li
              key={label}
              className={cn(
                innerCard,
                "flex min-h-[175px] items-start",
                wide
                  ? "col-span-2 gap-3 p-4 @min-[840px]:col-span-1 sm:gap-4 sm:px-6 sm:pt-9 @min-[1040px]:gap-[19px] @min-[1040px]:px-[34px]"
                  : "flex-col gap-2 p-3 pt-4 sm:flex-row sm:gap-4 sm:px-6 sm:pt-9 @min-[1040px]:gap-[19px] @min-[1040px]:px-[34px]",
              )}
            >
              <span aria-hidden className={cn(iconBadge, tint, "size-12 shrink-0 sm:size-16 @min-[1040px]:size-[76px]")}>
                {icon}
              </span>
              <dl className="flex min-w-0 flex-col gap-2 sm:gap-[19px]">
                <dt className="flex flex-wrap items-center gap-1.5 text-xs font-semibold leading-[18px] text-navy/60">
                  {label}
                  {note && (
                    <span className="rounded-full bg-success/15 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-success-strong">
                      {note}
                    </span>
                  )}
                </dt>
                <dd
                  className={cn(
                    "font-amount font-semibold leading-7 tabular-nums text-navy sm:leading-9",
                    wide ? "text-2xl" : "text-xl",
                    "sm:text-3xl @min-[1040px]:text-4xl",
                  )}
                >
                  {loading && value === null ? (
                    <span className="inline-block h-7 w-16 animate-pulse rounded-lg bg-surface align-middle sm:h-9 sm:w-24" />
                  ) : (
                    (value ?? "0")
                  )}
                </dd>
                <dd className="flex items-center gap-1.5 text-xs leading-[18px] text-success-strong">
                  {week.text === null ? (
                    <span className="inline-block h-3 w-14 animate-pulse rounded bg-surface sm:w-20" />
                  ) : (
                    <>
                      <ArrowUp className="size-3 shrink-0" aria-hidden />
                      <span>
                        <span className={cn("font-amount tabular-nums", week.bold && "font-semibold")}>{week.text}</span>{" "}
                        this week
                      </span>
                    </>
                  )}
                </dd>
              </dl>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
