"use client";

import Image from "next/image";
import { useState } from "react";
import { card } from "@/components/wallet/sections";
import { cn } from "@/lib/utils";

const regions = ["US", "UK", "EU", "CA", "AU"];
const currencies = ["USD", "GBP", "EUR", "CAD", "AUD"];

function Picker({ label, options, flags, more }: { label: string; options: string[]; flags?: boolean; more: string }) {
  const [selected, setSelected] = useState(options[0]);
  return (
    <fieldset className="min-w-0">
      <legend className="text-[10px]">{label}</legend>
      <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] font-semibold text-brand">
        {options.map((o) => (
          <button key={o} type="button" aria-pressed={selected === o} onClick={() => setSelected(o)}
            className={cn("flex h-7 min-w-12 items-center justify-center gap-1 rounded-lg border border-black/5 px-1", selected === o && "border-brand/20 bg-brand/10")}>
            {flags && <Image src={`/images/gift-cards/flags/${o.toLowerCase()}.png`} alt="" width={12} height={12} />}
            {o}
          </button>
        ))}
        <span>{more}</span>
      </div>
    </fieldset>
  );
}

export function Regions() {
  return (
    <section className={`${card} rounded-lg px-[11px] py-1.5`}>
      <h2 className="text-xs font-semibold leading-[18px]">Supported Regions &amp; Currencies</h2>
      <div className="mt-1 flex flex-wrap gap-x-6 gap-y-2">
        <Picker label="Region" options={regions} flags more="+5 More" />
        <Picker label="Currencies" options={currencies} more="+2 More" />
      </div>
    </section>
  );
}
