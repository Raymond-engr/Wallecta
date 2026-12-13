import type { Metadata } from "next";
import { TransactionBreakdown } from "@/components/transactions/transaction-breakdown";
import { TransactionStats } from "@/components/transactions/transaction-stats";
import { TransactionsBrowser } from "@/components/transactions/transactions-browser";
import { TransactionsHeader } from "@/components/transactions/transactions-header";
import { VolumeChart } from "@/components/transactions/volume-chart";

export const metadata: Metadata = { title: "Transactions" };

/**
 * Distilled mobile-first Transactions screen.
 * Mobile: Header -> Stats -> Filters & Ledger -> Transaction Insights -> Category Breakdown.
 * Desktop (xl+): Two balanced columns (657fr / 433fr) matching /gift-cards and /crypto.
 */
export default function TransactionsPage() {
  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
      <div className="grid min-w-0 grid-cols-1 gap-4">
        <TransactionsHeader />
        <TransactionStats />
        <TransactionsBrowser />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <VolumeChart />
        <TransactionBreakdown />
      </div>
    </div>
  );
}
