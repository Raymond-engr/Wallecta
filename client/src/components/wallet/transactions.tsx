"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Send } from "lucide-react";
import { mapApiStatus, StatusBadge } from "@/components/app/status-badge";
import { EmptyState, ErrorFallback } from "@/components/app/state-notice";
import { TransactionReceiptModal } from "@/components/transactions/transaction-receipt-modal";
import { formatNaira } from "@/lib/money";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetPagedTransactionsQuery } from "@/store/api/walletApi";
import type { TransactionItem } from "@/types/api/wallet";

const walletCategories = new Set(["DEPOSIT", "WITHDRAWAL", "P2P"]);

export function WalletTransactions() {
  const [selectedTx, setSelectedTx] = useState<TransactionItem | null>(null);
  const { data, isLoading, isError, refetch } = useGetPagedTransactionsQuery({ page: 1, limit: 15 });

  const rows = (data?.data ?? [])
    .filter((tx) => walletCategories.has(tx.category))
    .slice(0, 4);

  return (
    <>
      <section aria-labelledby="wallet-activity-heading" className={cn(card, "p-4 sm:p-5")}>
        <div className="flex items-center justify-between gap-2">
          <h2 id="wallet-activity-heading" className="text-sm font-bold text-navy">
            Recent Wallet Activity
          </h2>
          <Link href="/transactions" className="text-xs font-semibold text-brand hover:underline">
            See all &rsaquo;
          </Link>
        </div>

        {isLoading && rows.length === 0 ? (
          <div className="mt-3 space-y-2.5">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="h-14 animate-pulse rounded-xl bg-surface" />
            ))}
          </div>
        ) : isError && rows.length === 0 ? (
          <ErrorFallback
            compact
            className="mt-3"
            title="Unable to load wallet activity"
            onRetry={() => refetch()}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            compact
            className="mt-3"
            imageSrc="/images/transactions/empty-transactions.png"
            imageAlt="No wallet activity yet"
            title="No wallet activity yet"
            description="Your recent deposits, withdrawals, and P2P transfers will appear here."
          />
        ) : (
          <ul className="mt-2 divide-y divide-navy/10">
            {rows.map((tx) => {
              const isCredit = tx.direction === "CREDIT";
              const Icon =
                tx.category === "DEPOSIT"
                  ? ArrowDownLeft
                  : tx.category === "P2P"
                    ? Send
                    : ArrowUpRight;

              return (
                <li key={tx.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedTx(tx)}
                    className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-surface/60"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
                        <Icon className="size-4" aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-navy">{tx.title}</p>
                        <p className="mt-0.5 truncate text-xs text-navy/65">
                          {tx.detail} · {tx.createdAtLabel}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p
                        className={cn(
                          "font-amount text-xs font-bold tabular-nums",
                          isCredit ? "text-success-strong" : "text-ink-strong",
                        )}
                      >
                        {isCredit ? "+" : "-"}
                        {formatNaira(tx.amount)}
                      </p>
                      <div className="mt-1 flex justify-end">
                        <StatusBadge status={mapApiStatus(tx.status)} />
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <TransactionReceiptModal
        transaction={selectedTx}
        onClose={() => setSelectedTx(null)}
      />
    </>
  );
}
