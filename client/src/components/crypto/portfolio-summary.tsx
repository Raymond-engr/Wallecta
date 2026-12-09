import Image from "next/image";
import { Change } from "@/components/app/change";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";

// Sample values from the design; replace with API data.
const stats = [
  { label: "Total Holdings", value: "₦2,450.32" },
  { label: "Total Withdrawals", value: "₦1230.45" },
];

/** Figma 36:198. */
export function PortfolioSummary() {
  return (
    <section aria-labelledby="portfolio-summary" className={cn(card, "relative min-h-[218px] overflow-hidden bg-surface px-5 pt-[17px]")}>
      <h2 id="portfolio-summary" className="flex items-center gap-3 text-xs font-semibold leading-[18px]">
        Your Crypto Portfolio
        <span className="size-[18px] rounded-full bg-brand/10" aria-hidden />
      </h2>
      <div className="mt-2.5 flex items-start justify-between gap-2">
        <p className="font-amount text-2xl font-bold leading-[22px]">$2,450.32</p>
        <div className="-mt-1.5 text-right text-[10px] text-navy/50">
          <Change value={12.5} className="justify-end text-xs leading-[18px]" />
          vs. last week
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 divide-x divide-navy/10 text-[10px] font-semibold">
        {stats.map((s) => (
          <dl key={s.label} className="min-w-0 pr-2 [&:not(:first-child)]:pl-1.5">
            <dt className="text-navy/50">{s.label}</dt>
            <dd className="mt-2 font-amount text-sm font-bold leading-[27px] text-navy">{s.value}</dd>
          </dl>
        ))}
        <p className="self-end pl-2.5 font-amount text-sm font-bold leading-[27px] text-success">+$270.32</p>
      </div>
      {/* Decorative export of node 36:213; swap for a real chart when history exists. */}
      <Image src="/images/crypto/portfolio-wave.svg" alt="" width={808} height={76} className="pointer-events-none absolute left-[-60%] top-[158px] h-[76px] w-[192.4%] max-w-none" />
    </section>
  );
}
