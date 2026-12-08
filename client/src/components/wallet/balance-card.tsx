"use client";

import { useState } from "react";
import { Download, Eye, EyeOff, Upload } from "lucide-react";

export function BalanceCard() {
  const [hidden, setHidden] = useState(false);
  const money = (v: string) => (hidden ? "₦••••••" : v);
  const Icon = hidden ? EyeOff : Eye;

  return (
    <section aria-labelledby="balance" className="rounded-card bg-brand p-5 text-white sm:min-h-[260px] sm:px-[29px] sm:pb-[19px] sm:pt-[27px]">
      <div className="flex items-center gap-3">
        <h2 id="balance" className="text-base">Total Balance</h2>
        <button type="button" onClick={() => setHidden(!hidden)} aria-pressed={hidden} aria-label="Hide balances">
          <Icon className="size-4" />
        </button>
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <p className="font-amount text-4xl font-bold">{money("₦204,678.33")}</p>
        <p className="text-base text-[#2bff00]">12.5%<span className="block text-[10px] text-canvas">vs. last week</span></p>
      </div>
      <dl className="mt-9 flex flex-wrap gap-x-[30px] gap-y-2 text-xs">
        {["₦205,687.88", "₦14,600.77", "₦10,000.00"].map((v) => (
          <div key={v}>
            <dt className="font-extralight">Available Balance</dt>
            <dd className="mt-1 font-semibold">{money(v)}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 grid grid-cols-2 gap-[9px] text-base font-semibold">
        <button type="button" className="flex h-9 items-center justify-center gap-3 rounded-lg bg-canvas text-brand">
          <Download className="size-5" aria-hidden /> Deposit
        </button>
        <button type="button" className="flex h-9 items-center justify-center gap-3 rounded-lg border-[0.5px] border-canvas">
          <Upload className="size-5" aria-hidden /> Withdraw
        </button>
      </div>
    </section>
  );
}
