"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowUp, ChevronDown, Wallet } from "lucide-react";
import { ErrorFallback } from "@/components/app/state-notice";
import { card } from "@/lib/styles";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useGetWalletOverviewQuery } from "@/store/api/walletApi";

/** Figma 18:304 (636x144). */
export function WalletOverview() {
  const [range, setRange] = useState<7 | 30>(7);
  const { data, isLoading, isError, refetch } = useGetWalletOverviewQuery({ range });
  const overview = data?.data;

  const stats = [
    [
      "Deposits",
      overview ? formatNaira(overview.deposits) : "₦0.00",
      overview?.depositsChangePercent ?? "0%",
    ],
    [
      "Withdrawals",
      overview ? formatNaira(overview.withdrawals) : "₦0.00",
      overview?.withdrawalsChangePercent ?? "0%",
    ],
    [
      "Transactions",
      overview ? String(overview.transactionsCount) : "0",
      overview?.transactionsChangePercent ?? "0%",
    ],
  ];

  return (
    <section
      aria-labelledby="wallet-overview"
      className={cn(card, "relative min-h-36 overflow-hidden pb-2 pt-[39px]")}
    >
      <div className="absolute left-[18px] top-[13px] flex items-center gap-2.5">
        <span className="grid size-[29px] place-items-center rounded-full bg-brand/5 text-brand">
          <Wallet className="size-[18px]" strokeWidth={1.5} aria-hidden />
        </span>
        <h2 id="wallet-overview" className="text-xs font-semibold leading-[18px] text-navy">
          Wallet Overview
        </h2>
      </div>

      <div className="absolute right-[18px] top-3 h-[25px] w-[108px] rounded-lg border-[0.5px] border-navy/[0.08]">
        <label htmlFor="overview-range" className="sr-only">
          Time range
        </label>
        <select
          id="overview-range"
          value={String(range)}
          onChange={(e) => setRange(e.target.value === "30" ? 30 : 7)}
          className="size-full cursor-pointer appearance-none rounded-lg bg-transparent pl-2.5 pr-6 text-[11px] leading-[18px] text-navy/75"
        >
          <option value="7">Last 7 Days</option>
          <option value="30">Last 30 Days</option>
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-2 top-1/2 size-3 -translate-y-1/2 text-navy/60"
          aria-hidden
        />
      </div>

      {isLoading && !overview ? (
        <div className="mx-4 my-2 grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl bg-navy/5" />
          ))}
        </div>
      ) : isError && !overview ? (
        <div className="px-4 py-2">
          <ErrorFallback
            compact
            title="Unable to load wallet overview"
            onRetry={() => refetch()}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:items-center md:gap-6">
          <div className="relative h-[110px] w-full md:h-[116px]">
            <Image
              src="/images/dashboard/overview-chart.svg"
              alt="Line chart of wallet activity"
              fill
              className="object-fill"
            />
          </div>
          <dl className="grid grid-cols-3 px-[26px] md:pl-0">
            {stats.map(([label, value, change]) => (
              <div
                key={label}
                className="flex min-h-[98px] flex-col gap-1.5 border-l border-black/5 pl-3 pt-[18px] md:pl-4"
              >
                <dt className="text-xs leading-[18px] text-navy/70">{label}</dt>
                <dd className="whitespace-nowrap font-amount text-xs font-bold leading-[18px] tabular-nums text-ink-strong">
                  {value}
                </dd>
                <dd className="flex items-center gap-0.5 text-xs leading-[18px] text-success-strong">
                  <ArrowUp className="size-3" aria-label="Up" />
                  {change}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}
