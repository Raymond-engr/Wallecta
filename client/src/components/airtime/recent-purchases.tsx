"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { StatusBadge } from "@/components/app/status-badge";
import { cn } from "@/lib/utils";
import { airtimePurchases, dataPurchases, networkById } from "./data";
import { NetworkLogo } from "./network-logo";
import { outlined } from "./styles";

type Kind = "airtime" | "data";
const tabs: { id: Kind; label: string }[] = [
  { id: "airtime", label: "Recent Airtime Transactions" },
  { id: "data", label: "Recent Data Transactions" },
];
const columns = ["Date & Time", "Network", "Phone Number", "Amount", "Status"];

/**
 * Figma 77:3277 (panel), 77:3276 (active tab), 77:3356 (tab underline).
 * The active tab's tint is 62px tall and runs behind the panel, so it also shows in the panel's rounded corner.
 */
export function RecentPurchases() {
  const [kind, setKind] = useState<Kind>("airtime");
  const rows = kind === "airtime" ? airtimePurchases : dataPurchases;

  return (
    <section aria-labelledby="recent-purchases" className="isolate">
      <h2 id="recent-purchases" className="sr-only">Recent transactions</h2>
      <div className="flex items-center justify-between gap-2 pr-[15px]">
        <div role="group" aria-label="Transaction type" className="flex min-w-0 flex-wrap">
          {tabs.map(({ id, label }) => {
            const active = kind === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => setKind(id)}
                className={cn(
                  "relative h-[27px] whitespace-nowrap pt-1.5 text-[10px] font-semibold leading-[18px] transition-colors",
                  active
                    ? "px-7 text-brand before:absolute before:inset-x-0 before:top-0 before:-z-10 before:h-[62px] before:rounded-lg before:bg-brand/10 after:absolute after:inset-x-7 after:bottom-0 after:h-px after:bg-brand"
                    : "px-[13px] text-navy/30 hover:text-navy/60",
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
        {/* TODO: link to /transactions once that page exists. */}
        <button type="button" className="flex shrink-0 items-center gap-1 text-[10px] text-brand">View all <ArrowRight className="size-3" aria-hidden /></button>
      </div>

      <div className={cn(outlined, "min-h-[256px] border-navy/[0.03] bg-canvas px-4 pb-3.5 pt-[15px]")}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-[10px] text-navy">
            <caption className="sr-only">{kind === "airtime" ? "Recent airtime transactions" : "Recent data transactions"}</caption>
            <thead className="bg-brand/10">
              <tr className="h-6">
                {columns.map((name) => (
                  <th key={name} scope="col" className="px-3 font-normal first:rounded-tl-lg first:pl-3 last:rounded-tr-lg">{name}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-navy/5 border-x-[0.5px] border-b-[0.5px] border-navy/5">
              {rows.map(({ id, date, network, phone, amount, status }) => (
                <tr key={id} className="h-9">
                  <td className="whitespace-nowrap px-3">{date}</td>
                  <td className="px-3">
                    <span className="flex items-center gap-[5px]">
                      <NetworkLogo network={networkById[network]} className="size-4" />
                      {networkById[network].name}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3">{phone}</td>
                  <td className="px-3 font-amount text-xs font-bold">{amount}</td>
                  <td className="px-3"><StatusBadge status={status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
