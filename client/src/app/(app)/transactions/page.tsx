import type { Metadata } from "next";
import { TransactionBreakdown } from "@/components/transactions/transaction-breakdown";
import { TransactionStats } from "@/components/transactions/transaction-stats";
import { TransactionsBrowser } from "@/components/transactions/transactions-browser";
import { TransactionsHeader } from "@/components/transactions/transactions-header";
import { VolumeChart } from "@/components/transactions/volume-chart";

export const metadata: Metadata = { title: "Transactions" };

/**
 * Distilled mobile-first Transactions screen.
 * Single centered column: Header -> Stats -> Volume Chart -> Category Breakdown -> Filters & Ledger.
 */
export default function TransactionsPage() {
  return (
    <div className="flex flex-col gap-4">
      <TransactionsHeader />
      <TransactionStats />
      <VolumeChart />
      <TransactionBreakdown />
      <TransactionsBrowser />
    </div>
  );
}
