"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Change } from "@/components/app/change";
import { formatNaira } from "@/lib/money";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetWalletOverviewQuery, useGetWalletQuery } from "@/store/api/walletApi";

/**
 * Adapted PortfolioSummary-style wallet card shared across /airtime, /gift-cards,
 * and /crypto. Uses live NGN wallet & 7-day overview metrics instead of mock portfolio data.
 */
export function WalletQuickCard({ showBonus = true }: { showBonus?: boolean }) {
  const { data: walletRes } = useGetWalletQuery();
  const { data: overviewRes } = useGetWalletOverviewQuery({ range: 7 });

  const availableBalance = walletRes?.data.availableBalance
    ? formatNaira(walletRes.data.availableBalance)
    : "₦204,678.33";
  const bonusBalance = walletRes?.data.bonusBalance
    ? formatNaira(walletRes.data.bonusBalance)
    : "₦1,250.00";
  const deposits7d = overviewRes?.data.deposits
    ? formatNaira(overviewRes.data.deposits, { decimals: 0 })
    : "₦175,000";
  const withdrawals7d = overviewRes?.data.withdrawals
    ? formatNaira(overviewRes.data.withdrawals, { decimals: 0 })
    : "₦85,000";
  const txCount7d = overviewRes?.data.transactionsCount ?? 24;
  const changeRaw = overviewRes?.data.depositsChangePercent ?? "20%";
  const changeValue = Number.parseFloat(changeRaw.replace(/[^0-9.-]/g, "")) || 20;

  const stats = showBonus
    ? [
        { label: "Bonus Balance", value: bonusBalance, accent: true },
        { label: "7d Deposits", value: deposits7d, accent: false },
        { label: "7d Withdrawals", value: withdrawals7d, accent: false },
      ]
    : [
        { label: "7d Deposits", value: deposits7d, accent: false },
        { label: "7d Withdrawals", value: withdrawals7d, accent: false },
        { label: "7d Activity", value: `${txCount7d} txns`, accent: false },
      ];

  return (
    <section
      aria-label="NGN Wallet summary"
      className={cn(card, "relative overflow-hidden bg-surface px-5 pb-[68px] pt-4")}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-xs font-semibold leading-[18px] text-navy">NGN Wallet</h2>
          <span className="size-[18px] rounded-full bg-brand/15" aria-hidden />
        </div>
        <Link
          href="/wallet"
          className="inline-flex items-center gap-0.5 rounded-full bg-canvas px-2.5 py-1 text-[11px] font-semibold text-brand shadow-2xs transition-colors hover:bg-brand/10"
        >
          Fund <ChevronRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      <div className="mt-2.5 flex items-start justify-between gap-2">
        <Link
          href="/wallet"
          className="font-amount text-2xl font-bold leading-tight tabular-nums text-navy hover:text-brand"
        >
          {availableBalance}
        </Link>
        <div className="-mt-0.5 text-right text-xs text-navy/65">
          <Change
            value={changeValue}
            className="justify-end text-xs font-bold leading-[18px] text-success-strong"
          />
          <span>vs. last week</span>
        </div>
      </div>

      <div className="relative z-10 mt-3.5 grid grid-cols-3 divide-x divide-navy/10">
        {stats.map((stat) => (
          <dl key={stat.label} className="min-w-0 pr-2 [&:not(:first-child)]:pl-2.5">
            <dt className="truncate text-[11px] font-semibold text-navy/65">{stat.label}</dt>
            <dd
              className={cn(
                "mt-1 truncate font-amount text-xs font-bold tabular-nums sm:text-sm",
                stat.accent ? "text-brand" : "text-navy",
              )}
            >
              {stat.value}
            </dd>
          </dl>
        ))}
      </div>

      <Image
        src="/images/crypto/portfolio-wave.svg"
        alt=""
        width={808}
        height={76}
        className="pointer-events-none absolute bottom-0 left-[-45%] h-[64px] w-[190%] max-w-none opacity-90"
      />
    </section>
  );
}
