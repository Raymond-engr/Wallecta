"use client";

import { Activity, ArrowDownLeft, ArrowUpRight, Coins } from "lucide-react";
import { ErrorFallback } from "@/components/app/state-notice";
import { formatNaira } from "@/lib/money";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetWalletOverviewQuery, useGetWalletQuery } from "@/store/api/walletApi";

export function TransactionStats() {
  const {
    data: walletRes,
    isLoading: walletLoading,
    isError: walletError,
    refetch: refetchWallet,
  } = useGetWalletQuery();
  const {
    data: overviewRes,
    isLoading: overviewLoading,
    isError: overviewError,
    refetch: refetchOverview,
  } = useGetWalletOverviewQuery({ range: 30 });

  const isLoading = walletLoading || overviewLoading;
  const isError = (walletError && !walletRes) || (overviewError && !overviewRes);

  const items = [
    {
      label: "Wallet Balance",
      value: walletRes?.data.availableBalance
        ? formatNaira(walletRes.data.availableBalance, { decimals: 0 })
        : "₦0",
      sub: "Available NGN",
      icon: Coins,
      badge: "bg-brand/10 text-brand",
    },
    {
      label: "30d Deposits",
      value: overviewRes?.data.deposits
        ? formatNaira(overviewRes.data.deposits, { decimals: 0 })
        : "₦0",
      sub: `${overviewRes?.data.depositsChangePercent ?? "0%"} vs prior 30d`,
      icon: ArrowDownLeft,
      badge: "bg-success/15 text-success-strong",
    },
    {
      label: "30d Withdrawals",
      value: overviewRes?.data.withdrawals
        ? formatNaira(overviewRes.data.withdrawals, { decimals: 0 })
        : "₦0",
      sub: `${overviewRes?.data.withdrawalsChangePercent ?? "0%"} vs prior 30d`,
      icon: ArrowUpRight,
      badge: "bg-pending/20 text-navy",
    },
    {
      label: "30d Activity",
      value: `${overviewRes?.data.transactionsCount ?? 0} txns`,
      sub: `${overviewRes?.data.transactionsChangePercent ?? "0%"} vs prior 30d`,
      icon: Activity,
      badge: "bg-lavender/35 text-navy",
    },
  ];

  if (isLoading && !walletRes && !overviewRes) {
    return (
      <section aria-label="Transaction summary" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div key={idx} className={cn(card, "h-[88px] animate-pulse bg-surface")} />
        ))}
      </section>
    );
  }

  if (isError) {
    return (
      <section aria-label="Transaction summary">
        <ErrorFallback
          compact
          title="Unable to load transaction summary"
          onRetry={() => {
            if (walletError) refetchWallet();
            if (overviewError) refetchOverview();
          }}
        />
      </section>
    );
  }

  return (
    <section aria-labelledby="transaction-stats-heading">
      <h2 id="transaction-stats-heading" className="sr-only">
        Transaction summary
      </h2>
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {items.map(({ label, value, sub, icon: Icon, badge }) => (
          <li key={label} className={cn(card, "flex items-start gap-2.5 px-3 py-3")}>
            <span
              aria-hidden
              className={cn("grid size-8 shrink-0 place-items-center rounded-full", badge)}
            >
              <Icon className="size-4" strokeWidth={1.75} />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-navy/70">{label}</p>
              <p className="mt-0.5 truncate font-amount text-sm font-bold tabular-nums text-navy">
                {value}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-navy/60">{sub}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
