"use client";

import { useState } from "react";
import { Change } from "@/components/app/change";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { coins } from "./data";

const tabs = ["Top Gainers", "Top Losers", "All Markets"] as const;
const columns = ["#", "Assets", "Price", "24h Change", "Market Cap", "Action"];
const markets = coins.filter((c) => c.marketCap);

/** Figma 36:451. */
export function Markets() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("All Markets");
  const rows =
    tab === "All Markets"
      ? markets
      : markets
          .filter((c) => (tab === "Top Gainers" ? c.change > 0 : c.change < 0))
          .sort((a, b) => Math.abs(b.change) - Math.abs(a.change));

  return (
    <section aria-labelledby="crypto-markets" className={cn(card, "min-h-[273px] min-w-0 overflow-hidden rounded-lg border-[0.5px] border-brand/20 text-ink-strong")}>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 px-[13px] py-1.5">
        <h2 id="crypto-markets" className="text-xs font-semibold leading-[18px] text-navy">Crypto Markets &amp; Rates</h2>
        <div className="flex gap-3 text-[10px] text-navy">
          {tabs.map((t) => (
            <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)} className={cn(tab === t && "font-semibold text-brand")}>
              {t}
            </button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[420px] text-left text-[10px]">
          <thead className="bg-surface text-ink-strong/60">
            <tr className="h-[27px]">
              {columns.map((h) => (
                <th key={h} scope="col" className="px-1.5 font-normal first:pl-[14px] last:text-center">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-navy/5">
            {rows.map((c, i) => (
              <tr key={c.symbol} className="h-[39px] whitespace-nowrap">
                <td className="px-1.5 pl-[14px]">{i + 1}</td>
                <td className="px-1.5">
                  <span className="block text-xs font-semibold leading-[18px]">{c.name}</span>
                  {c.symbol}
                </td>
                <td className="px-1.5">{c.price}</td>
                <td className="px-1.5"><Change value={c.change} className="text-xs" /></td>
                <td className="px-1.5">{c.marketCap}</td>
                <td className="px-1.5 text-center">
                  <button type="button" aria-label={`Trade ${c.name}`} className="h-6 rounded-full bg-brand/5 px-[9px] font-semibold text-brand">Trade</button>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr className="h-[205px]">
                <td colSpan={columns.length} className="text-center text-navy/50">No losers in the last 24 hours.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
