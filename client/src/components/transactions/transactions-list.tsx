"use client";

import Image from "next/image";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  Gift,
  Globe,
  Plane,
  Receipt,
  Send,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { mapApiStatus, StatusBadge } from "@/components/app/status-badge";
import { formatNaira } from "@/lib/money";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import type { TransactionCategory, TransactionItem } from "@/types/api/wallet";
import { Pagination } from "./pagination";

interface TransactionsListProps {
  rows: TransactionItem[];
  total: number;
  pageSize: number;
  page: number;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  isFiltered: boolean;
  onRetry: () => void;
  onResetFilters: () => void;
  onPageChange: (page: number) => void;
  onSelect: (tx: TransactionItem) => void;
}

const categoryIcons: Record<TransactionCategory, LucideIcon> = {
  DEPOSIT: ArrowDownLeft,
  WITHDRAWAL: ArrowUpRight,
  P2P: Send,
  BILLS: Receipt,
  GIFTCARD: Gift,
  ESIM: Globe,
  FLIGHT: Plane,
  CARD: CreditCard,
  CRYPTO: Wallet,
};

function CategoryAvatar({ tx }: { tx: TransactionItem }) {
  if (tx.logo) {
    return (
      <Image
        src={tx.logo}
        alt=""
        width={36}
        height={36}
        className="size-9 shrink-0 rounded-full object-cover"
      />
    );
  }
  const Icon = categoryIcons[tx.category] ?? Wallet;
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
      <Icon className="size-4" strokeWidth={1.75} aria-hidden />
    </span>
  );
}

export function TransactionsList({
  rows,
  total,
  pageSize,
  page,
  isLoading,
  isFetching,
  isError,
  isFiltered,
  onRetry,
  onResetFilters,
  onPageChange,
  onSelect,
}: TransactionsListProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);

  return (
    <section aria-labelledby="transactions-list-heading" className={cn(card, "flex flex-col p-4")}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 id="transactions-list-heading" className="text-sm font-bold text-navy">
          Ledger
        </h2>
        <span className="font-amount text-xs font-semibold tabular-nums text-navy/65">
          {total.toLocaleString("en-US")} {total === 1 ? "record" : "records"}
        </span>
      </div>

      {isLoading ? (
        <div className="space-y-2.5" aria-busy="true" aria-label="Loading transactions">
          {[0, 1, 2, 3, 4].map((idx) => (
            <div key={idx} className="h-14 animate-pulse rounded-xl bg-surface" />
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-danger/20 bg-danger/5 px-4 py-10 text-center">
          <p className="text-sm font-semibold text-navy">Unable to load transactions</p>
          <p className="mt-1 text-xs text-navy/70">
            Check your connection and try loading the ledger again.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 h-9 rounded-xl bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-hover"
          >
            Try again
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-navy/10 bg-surface px-4 py-10 text-center">
          {!isFiltered && (
            <div className="relative mb-3 size-28">
              <Image
                src="/images/transactions/empty-transactions.png"
                alt="No transactions yet"
                fill
                sizes="112px"
                className="object-contain"
              />
            </div>
          )}
          <p className="text-sm font-semibold text-navy">No transactions found</p>
          <p className="mt-1 text-xs text-navy/70">
            {isFiltered
              ? "No records match your current search or filter selection."
              : "Your completed and pending wallet activity will appear here."}
          </p>
          {isFiltered && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-4 h-9 rounded-xl bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-hover"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className={cn("transition-opacity", isFetching && "opacity-70")}>
          {/* Mobile row list */}
          <ul className="divide-y divide-navy/10 md:hidden">
            {rows.map((tx) => {
              const isCredit = tx.direction === "CREDIT";
              const signedAmount = `${isCredit ? "+" : "-"}${formatNaira(tx.amount)}`;

              return (
                <li key={tx.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(tx)}
                    className="flex w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-surface/70"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <CategoryAvatar tx={tx} />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-navy">{tx.title}</p>
                        <p className="mt-0.5 truncate text-xs text-navy/65">
                          {tx.categoryLabel} · {tx.createdAtLabel}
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
                        {signedAmount}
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

          {/* Desktop table — fits container width with zero horizontal scroll */}
          <div className="hidden md:block">
            <table className="w-full table-fixed border-separate border-spacing-0 text-left text-xs text-navy">
              <colgroup>
                <col className="w-[38%]" />
                <col className="w-[21%]" />
                <col className="w-[15%]" />
                <col className="w-[15%]" />
                <col className="w-[11%]" />
              </colgroup>
              <thead>
                <tr className="h-11 bg-surface text-[11px] font-semibold text-navy/70">
                  <th scope="col" className="rounded-l-xl pl-3 pr-2 font-semibold">
                    Transaction
                  </th>
                  <th scope="col" className="px-2 font-semibold">
                    Amount
                  </th>
                  <th scope="col" className="px-2 font-semibold">
                    Date
                  </th>
                  <th scope="col" className="px-2 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="rounded-r-xl pl-2 pr-3 text-right font-semibold">
                    Receipt
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-navy/10">
                {rows.map((tx) => {
                  const isCredit = tx.direction === "CREDIT";
                  const signedAmount = `${isCredit ? "+" : "-"}${formatNaira(tx.amount)}`;
                  const hasFee = Number(tx.fee ?? 0) > 0;

                  return (
                    <tr
                      key={tx.id}
                      onClick={() => onSelect(tx)}
                      className="h-[60px] cursor-pointer transition-colors hover:bg-surface/80"
                    >
                      <th scope="row" className="pl-3 pr-2 font-normal">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <CategoryAvatar tx={tx} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-navy">{tx.title}</p>
                            <p className="truncate text-xs text-navy/65">
                              {tx.categoryLabel} · {tx.reference ?? tx.id}
                            </p>
                          </div>
                        </div>
                      </th>
                      <td className="px-2">
                        <p
                          className={cn(
                            "truncate font-amount text-xs font-bold tabular-nums",
                            isCredit ? "text-success-strong" : "text-ink-strong",
                          )}
                        >
                          {signedAmount}
                        </p>
                        {hasFee && (
                          <p className="truncate font-amount text-xs tabular-nums text-navy/60">
                            Fee {formatNaira(tx.fee ?? "0.00")}
                          </p>
                        )}
                      </td>
                      <td className="truncate px-2 text-xs text-navy/70">
                        {tx.createdAtLabel}
                      </td>
                      <td className="px-2">
                        <StatusBadge status={mapApiStatus(tx.status)} />
                      </td>
                      <td className="pl-2 pr-3 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelect(tx);
                          }}
                          aria-label={`View receipt for ${tx.title}`}
                          className="h-7 rounded-full bg-brand/10 px-2.5 text-[11px] font-semibold text-brand transition-colors hover:bg-brand/20"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 pt-3">
        <p className="text-xs text-navy/70">
          Showing{" "}
          <span className="font-amount font-semibold tabular-nums text-navy">
            {from}-{to}
          </span>{" "}
          of{" "}
          <span className="font-amount font-semibold tabular-nums text-navy">
            {total.toLocaleString("en-US")}
          </span>{" "}
          transactions
        </p>
        {pageCount > 1 && (
          <Pagination page={page} pageCount={pageCount} onPageChange={onPageChange} />
        )}
      </div>
    </section>
  );
}
