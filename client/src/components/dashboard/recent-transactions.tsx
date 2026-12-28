"use client";

import Image from "next/image";
import Link from "next/link";
import { ChartNoAxesColumn, EllipsisVertical, Gift, Wallet, type LucideIcon } from "lucide-react";
import { mapApiStatus, StatusBadge } from "@/components/app/status-badge";
import { EmptyState, ErrorFallback } from "@/components/app/state-notice";
import { card } from "@/lib/styles";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useGetTransactionsQuery } from "@/store/api/walletApi";
import type { TransactionCategory } from "@/types/api/wallet";

const categoryIcons: Partial<Record<TransactionCategory, LucideIcon>> = {
  BILLS: ChartNoAxesColumn,
  DEPOSIT: Wallet,
  WITHDRAWAL: Wallet,
  GIFTCARD: Gift,
};

/** Figma 18:206 (448x450). Shows the latest 3 transactions from RTK Query. */
export function RecentTransactions() {
  const { data, isLoading, isError, refetch } = useGetTransactionsQuery({ page: 1, limit: 5 });
  const rows = data?.data.slice(0, 3) ?? [];

  return (
    <section aria-labelledby="recent-transactions" className={cn(card, "overflow-hidden bg-surface pb-1")}>
      <div className="flex items-center justify-between px-4 pt-4">
        <h2 id="recent-transactions" className="text-sm font-bold text-navy sm:text-base">
          Recent Transactions
        </h2>
        <Link href="/transactions" className="text-xs font-semibold text-brand hover:underline">
          See all &rsaquo;
        </Link>
      </div>

      {isLoading && rows.length === 0 ? (
        <div className="mx-[19px] my-3 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[60px] animate-pulse rounded-xl bg-navy/5" />
          ))}
        </div>
      ) : isError && rows.length === 0 ? (
        <div className="mx-[19px] my-3">
          <ErrorFallback
            compact
            title="Unable to load recent transactions"
            onRetry={() => refetch()}
          />
        </div>
      ) : rows.length === 0 ? (
        <div className="mx-[19px] my-3">
          <EmptyState
            compact
            imageSrc="/images/transactions/empty-transactions.png"
            imageAlt="No transactions yet"
            title="No transactions yet"
            description="Your recent deposits, bills, and transfers will appear here."
          />
        </div>
      ) : (
        <ul className="mx-[19px] mt-1.5 divide-y divide-navy/10">
          {rows.map((tx, index) => {
            const Glyph = categoryIcons[tx.category] ?? Wallet;
            const formattedAmount = `${tx.direction === "DEBIT" ? "-" : "+"}${formatNaira(tx.amount)}`;
            const danger = index === 0 && tx.direction === "DEBIT";

            return (
              <li key={tx.id} className="flex min-h-[74px] items-center py-3 pr-1.5">
                <div className="flex min-w-0 flex-1 items-start gap-[15px]">
                  {tx.logo ? (
                    <Image src={tx.logo} alt="" width={36} height={36} className="size-9 shrink-0" />
                  ) : (
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lavender/20 text-brand">
                      <Glyph className="size-6" strokeWidth={1.5} aria-hidden />
                    </span>
                  )}
                  <div className="min-w-0 self-center">
                    <p className="truncate text-xs font-semibold leading-[18px] text-navy">{tx.title}</p>
                    <p className="flex items-center gap-[5px] text-xs leading-[normal] text-navy">
                      <span className="whitespace-nowrap">{tx.categoryLabel}</span>
                      <span aria-hidden className="size-0.5 shrink-0 rounded-full bg-navy" />
                      <span className="truncate font-amount">{tx.detail}</span>
                    </p>
                  </div>
                </div>
                <div className="w-[96px] shrink-0 text-right">
                  <p
                    className={cn(
                      "font-amount text-xs font-bold leading-[18px] tabular-nums",
                      danger ? "text-danger-strong" : "text-ink-strong",
                    )}
                  >
                    {formattedAmount}
                  </p>
                  <div className="mt-0.5">
                    <StatusBadge status={mapApiStatus(tx.status)} />
                  </div>
                  <p className="mt-0.5 text-xs font-medium leading-[16px] text-navy/65">{tx.createdAtLabel}</p>
                </div>
                <Link
                  href="/transactions"
                  aria-label={`View details for ${tx.title}`}
                  className="ml-px mt-1.5 grid size-6 shrink-0 place-items-center text-navy/70 hover:text-navy"
                >
                  <EllipsisVertical className="size-5" strokeWidth={1.5} aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
