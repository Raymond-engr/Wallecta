"use client";

import { ErrorFallback } from "@/components/app/state-notice";
import { isCompanion } from "@/lib/app-mode";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetPagedTransactionsQuery } from "@/store/api/walletApi";
import type { TransactionCategory } from "@/types/api/wallet";

const categoryMeta: Record<
  TransactionCategory,
  { label: string; stroke: string; dot: string }
> = {
  GIFTCARD: { label: "Gift Cards", stroke: "stroke-brand", dot: "bg-brand" },
  CRYPTO: { label: "Crypto", stroke: "stroke-lavender", dot: "bg-lavender" },
  BILLS: { label: "Bills & Airtime", stroke: "stroke-chart-sky", dot: "bg-chart-sky" },
  DEPOSIT: { label: "Deposits", stroke: "stroke-chart-amber", dot: "bg-chart-amber" },
  WITHDRAWAL: { label: "Withdrawals", stroke: "stroke-chart-green", dot: "bg-chart-green" },
  P2P: { label: "P2P", stroke: "stroke-chart-azure", dot: "bg-chart-azure" },
  ESIM: { label: "Travel eSIM", stroke: "stroke-chart-violet", dot: "bg-chart-violet" },
  FLIGHT: { label: "Flights", stroke: "stroke-brand/60", dot: "bg-brand/60" },
  CARD: { label: "Virtual Cards", stroke: "stroke-navy/40", dot: "bg-navy/40" },
};

const size = 148;
const stroke = 18;
const radius = (size - stroke) / 2;
const circumference = 2 * Math.PI * radius;
const gap = 2;

export function TransactionBreakdown() {
  const { data, isLoading, isError, refetch } = useGetPagedTransactionsQuery({ page: 1, limit: 50 });

  const rows = (data?.data ?? []).filter((tx) => !(isCompanion && tx.category === "CRYPTO"));
  const totalCount = rows.length;

  const counts = new Map<TransactionCategory, number>();
  for (const tx of rows) {
    counts.set(tx.category, (counts.get(tx.category) ?? 0) + 1);
  }

  const breakdown = Array.from(counts.entries())
    .map(([category, count]) => ({
      category,
      count,
      percent: totalCount > 0 ? Math.round((count / totalCount) * 100) : 0,
      ...categoryMeta[category],
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const percentSum = breakdown.reduce((acc, item) => acc + item.percent, 0) || 1;
  const { arcs } = breakdown.reduce<{
    offsetAcc: number;
    arcs: { item: (typeof breakdown)[number]; dash: string; offset: number }[];
  }>(
    (acc, item) => {
      const length = (item.percent / percentSum) * circumference;
      acc.arcs.push({
        item,
        dash: `${Math.max(length - gap, 0)} ${circumference}`,
        offset: -(acc.offsetAcc + gap / 2),
      });
      acc.offsetAcc += length;
      return acc;
    },
    { offsetAcc: 0, arcs: [] },
  );

  return (
    <section aria-labelledby="transaction-breakdown-heading" className={cn(card, "p-4 sm:p-5")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="transaction-breakdown-heading" className="text-sm font-bold text-navy">
          Category Breakdown
        </h2>
        <span className="font-amount text-xs font-semibold tabular-nums text-navy/65">
          {totalCount} recent
        </span>
      </div>

      {isLoading && rows.length === 0 ? (
        <div className="mt-4 h-[148px] animate-pulse rounded-xl bg-surface" />
      ) : isError && rows.length === 0 ? (
        <ErrorFallback
          compact
          className="mt-4"
          title="Unable to load category breakdown"
          onRetry={() => refetch()}
        />
      ) : breakdown.length === 0 ? (
        <p className="mt-4 text-xs text-navy/65">
          Category distribution will appear once you have transactions.
        </p>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-5 sm:flex-row sm:items-center">
          <div className="relative size-[148px] shrink-0">
            <svg viewBox={`0 0 ${size} ${size}`} aria-hidden className="size-full">
              {arcs.map(({ item, dash, offset }) => (
                <circle
                  key={item.category}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  strokeWidth={stroke}
                  strokeDasharray={dash}
                  strokeDashoffset={offset}
                  transform={`rotate(-90 ${size / 2} ${size / 2})`}
                  className={item.stroke}
                />
              ))}
            </svg>
            <div className="absolute inset-0 grid place-content-center text-center">
              <p className="font-amount text-lg font-bold tabular-nums text-navy">
                {totalCount}
              </p>
              <p className="text-[11px] font-medium text-navy/65">Txns</p>
            </div>
          </div>

          <ul className="w-full min-w-0 flex-1 space-y-2.5">
            {breakdown.map((item) => (
              <li
                key={item.category}
                className="flex items-center justify-between gap-2 text-xs text-navy"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", item.dot)} />
                  <span className="truncate font-medium">{item.label}</span>
                </span>
                <span className="shrink-0 font-amount font-bold tabular-nums text-navy">
                  {item.percent}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
