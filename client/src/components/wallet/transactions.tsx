"use client";

import { useState } from "react";
import { Download, EllipsisVertical, Upload } from "lucide-react";
import { cn } from "@/lib/utils";
import { card } from "./sections";

// Sample rows from the design; replace with API data.
const rows = [
  ["Aug 28, 2026 10:24 AM", "Deposit", "DEP-74583921", "+₦50,000.00", "Completed"],
  ["Aug 27, 2026 08:15 AM", "Withdraw", "WTH-28475632", "-₦25,000.00", "Processing"],
  ["Aug 26, 2026 11:45 AM", "Deposit", "DEP-63920174", "+₦100,000.00", "Completed"],
  ["Aug 25, 2026 04:32 PM", "Withdraw", "WTH-19384756", "-₦15,000.00", "Completed"],
  ["Aug 24, 2026 09:17 AM", "Deposit", "DEP-56283901", "+₦75,000.00", "Completed"],
  ["Aug 23, 2026 02:45 PM", "Withdraw", "WTH-79384756", "-₦15,000.00", "Failed"],
];
const filters = [["All", ""], ["Deposits", "Deposit"], ["Withdrawals", "Withdraw"]];
const tone: Record<string, string> = {
  Completed: "bg-success/20 text-success",
  Processing: "bg-pending/20 text-pending",
  Failed: "bg-danger/20 text-danger",
};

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
      <div className="mt-1 overflow-x-auto">
        <table className="w-full min-w-[540px] text-left text-[10px] text-navy">
          <thead className="bg-brand/10">
            <tr className="h-[29px]">
              {["Date & Time", "Type", "Reference", "Amount", "Status", "Action"].map((h) => (
                <th key={h} scope="col" className="px-2 font-normal first:rounded-tl-xl first:pl-5 last:rounded-tr-xl">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/5">
            {rows.filter((r) => !type || r[1] === type).map(([date, kind, ref, amount, status]) => {
              const Icon = kind === "Deposit" ? Download : Upload;
              return (
                <tr key={ref} className="h-9 text-navy/50">
                  <td className="whitespace-nowrap px-2 pl-4">
                    <span className={cn("mr-2 inline-grid size-[18px] place-items-center rounded-full align-middle text-white", kind === "Deposit" ? "bg-brand" : "bg-warning")}>
                      <Icon className="size-3" aria-hidden />
                    </span>
                    {date}
                  </td>
                  <td className="px-2">{kind}</td>
                  <td className="whitespace-nowrap px-2">{ref}</td>
                  <td className={cn("px-2 font-amount text-[8px] font-bold", amount.startsWith("+") ? "text-success" : "text-danger")}>{amount}</td>
                  <td className="px-2"><span className={cn("rounded-full px-1.5 py-0.5 text-[8px]", tone[status])}>{status}</span></td>
                  <td className="whitespace-nowrap px-2">
                    <button type="button" className="rounded-full bg-brand/20 px-2 text-[8px] text-brand">View</button>
                    <button type="button" aria-label={`More options for ${ref}`} className="ml-2 align-middle"><EllipsisVertical className="size-3" /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
