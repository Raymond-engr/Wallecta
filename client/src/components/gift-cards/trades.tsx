import Image from "next/image";
import Link from "next/link";
import { ArrowRight, EllipsisVertical } from "lucide-react";
import { card } from "@/components/wallet/sections";
import { cn } from "@/lib/utils";
import { brands } from "./data";

const trades = [
  ["Aug 28, 2026", "10:24 AM", "Amazon", "$100", "₦1500.00", "₦150,000.00", "Completed"],
  ["Aug 27, 2026", "02:33 PM", "Apple", "$50", "₦1480.00", "₦74,000.00", "Processing"],
  ["Aug 26, 2026", "11:05 AM", "Google Play", "$25", "₦1460.00", "₦36,500.00", "Completed"],
  ["Aug 25, 2026", "09:19 PM", "Steam", "$100", "₦1420.00", "₦71,000.00", "Completed"],
];

export function Trades() {
  return (
    <section id="trades" className={`${card} px-[18px] py-3.5`}>
      <div className="flex items-center justify-between gap-2 text-xs font-semibold">
        <h2>Recent Gift Card Trades</h2>
        <Link href="/transactions" className="flex items-center gap-1.5 text-brand">View all services <ArrowRight className="size-3" aria-hidden /></Link>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-[10px] text-navy">
          <thead className="bg-brand/10 text-[11px]">
            <tr className="h-8">
              {["Date & Time", "Gift Card", "Amount", "Rate", "You Receive", "Status", "Action"].map((h) => (
                <th key={h} scope="col" className="px-2 font-normal first:rounded-tl-[13px] first:pl-4 last:rounded-tr-[13px]">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/5">
            {trades.map(([date, time, brand, amount, rate, receive, status]) => (
              <tr key={date} className="h-10 whitespace-nowrap">
                <td className="px-2 pl-4">{date} <span className="ml-1 text-[8px]">{time}</span></td>
                <td className="px-2">
                  <Image src={brands.find((b) => b.name === brand)!.logo} alt="" width={12} height={12} className="mr-1 inline size-3 object-contain" />
                  {brand} US
                </td>
                <td className="px-2 text-[11px]">{amount}</td>
                <td className="px-2 font-amount text-[9px] font-bold">{rate}</td>
                <td className="px-2 font-amount text-[9px] font-bold">{receive}</td>
                <td className="px-2">
                  <span className={cn("rounded-full px-1.5 py-0.5 text-[8px]", status === "Completed" ? "bg-success/20 text-success" : "bg-pending/20 text-pending")}>{status}</span>
                </td>
                <td className="px-2">
                  <button type="button" className="rounded-full bg-brand/20 px-2 text-[8px] text-brand">View</button>
                  <button type="button" aria-label={`More options for ${brand} trade`} className="ml-3 align-middle"><EllipsisVertical className="size-3" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
