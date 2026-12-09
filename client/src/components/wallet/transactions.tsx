"use client";

import { useState } from "react";
import { TransactionsTable, type Transaction } from "@/components/app/transactions-table";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";

// Sample rows from the design; replace with API data.
const rows: Transaction[] = [
  { date: "Aug 28, 2026 10:24 AM", type: "Deposit", reference: "DEP-74583921", amount: "+₦50,000.00", status: "Completed" },
  { date: "Aug 27, 2026 08:15 AM", type: "Withdraw", reference: "WTH-28475632", amount: "-₦25,000.00", status: "Processing" },
  { date: "Aug 26, 2026 11:45 AM", type: "Deposit", reference: "DEP-63920174", amount: "+₦100,000.00", status: "Completed" },
  { date: "Aug 25, 2026 04:32 PM", type: "Withdraw", reference: "WTH-19384756", amount: "-₦15,000.00", status: "Completed" },
  { date: "Aug 24, 2026 09:17 AM", type: "Deposit", reference: "DEP-56283901", amount: "+₦75,000.00", status: "Completed" },
  { date: "Aug 23, 2026 02:45 PM", type: "Withdraw", reference: "WTH-79384756", amount: "-₦15,000.00", status: "Failed" },
];
const filters = [["All", ""], ["Deposits", "Deposit"], ["Withdrawals", "Withdraw"]];

export function Transactions() {
  const [type, setType] = useState("");

  return (
    <section className={`${card} min-h-[338px] px-3.5 py-2 sm:px-5`}>
      <div className="flex flex-wrap items-center justify-between gap-2 py-1">
        <div>
          <h2 className="text-xs font-semibold">Wallet Transactions</h2>
          <p className="text-[10px]">View and manage all your wallet transactions.</p>
        </div>
        <div className="flex flex-wrap gap-2 text-[10px]">
          {filters.map(([label, value]) => (
            <button key={label} type="button" aria-pressed={type === value} onClick={() => setType(value)}
              className={cn("h-7 rounded-lg border-[0.5px] border-navy/5 px-2 text-navy/50", type === value && "bg-brand px-4 text-white")}>
              {label}
            </button>
          ))}
          <span className="flex h-7 items-center px-2 text-navy/50">Last 7 days</span>
        </div>
      </div>
      <div className="mt-1">
        <TransactionsTable rows={rows.filter((r) => !type || r.type === type)} showIcons />
      </div>
    </section>
  );
}
