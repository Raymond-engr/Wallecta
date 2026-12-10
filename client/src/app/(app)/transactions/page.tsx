import type { Metadata } from "next";
import { TransactionInsights } from "@/components/transactions/transaction-insights";
import { TransactionStats } from "@/components/transactions/transaction-stats";
import { TransactionsBrowser } from "@/components/transactions/transactions-browser";
import { TransactionsHeader } from "@/components/transactions/transactions-header";

export const metadata: Metadata = { title: "Transactions" };

/**
 * Figma 76:2458. Two columns (664 / 420, 23px gap) from xl. Left column spacing: header to stats 34px,
 * stats to filters 13px, filters to table 27px (that last gap lives in TransactionsBrowser).
 */
export default function TransactionsPage() {
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,664fr)_minmax(0,420fr)] xl:gap-x-[23px]">
      <div className="grid min-w-0 grid-cols-1 content-start">
        <TransactionsHeader />
        <div className="mt-[34px]">
          <TransactionStats />
        </div>
        <div className="mt-[13px]">
          <TransactionsBrowser />
        </div>
      </div>
      <div className="min-w-0 xl:pt-3.5">
        <TransactionInsights />
      </div>
    </div>
  );
}
