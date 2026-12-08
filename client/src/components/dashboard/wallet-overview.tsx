import Image from "next/image";
import { ArrowUp, ChevronDown, Wallet } from "lucide-react";
import { card } from "@/components/wallet/sections";

// Sample values from the design; replace with API data.
const stats = [
  ["Deposits", "₦175,000.00", "20%"],
  ["Withdrawals", "₦85,000.00", "12%"],
  ["Transactions", "24", "8%"],
];

/** Figma 18:304 (636x144). */
export function WalletOverview() {
  return (
    <section aria-labelledby="wallet-overview" className={`${card} relative min-h-36 overflow-hidden px-[26px] pb-2 pt-[39px]`}>
      <div className="absolute left-[26px] top-[13px] flex items-center gap-2.5">
        <span className="grid size-[29px] place-items-center rounded-full bg-brand/5 text-brand">
          <Wallet className="size-[18px]" strokeWidth={1.5} aria-hidden />
        </span>
        <h2 id="wallet-overview" className="text-xs font-semibold leading-[18px] text-navy">Wallet Overview</h2>
      </div>
      {/* TODO: wire the range to the data. The 30-day option is not in the design. */}
      <div className="absolute right-[18px] top-3 h-[23px] w-[87px] rounded-lg border-[0.5px] border-navy/[0.03]">
        <label htmlFor="overview-range" className="sr-only">Time range</label>
        <select id="overview-range" defaultValue="7" className="size-full cursor-pointer appearance-none rounded-lg bg-transparent pl-[8.5px] pr-6 text-[10px] leading-[18px] text-navy/50 opacity-50">
          <option value="7">Last 7 Days</option>
          <option value="30">Last 30 Days</option>
        </select>
        <ChevronDown className="pointer-events-none absolute left-[68.5px] top-[5.5px] size-3 text-navy/50" aria-hidden />
      </div>
      <div className="flex flex-col gap-4 md:flex-row md:gap-[19px]">
        <Image src="/images/dashboard/overview-chart.svg" alt="Line chart of wallet activity" width={213} height={93} className="shrink-0" />
        <dl className="grid flex-1 grid-cols-3">
          {stats.map(([label, value, change]) => (
            <div key={label} className="flex min-h-[98px] flex-col gap-1.5 border-l border-black/5 pl-[7px] pt-[18px]">
              <dt className="text-xs leading-[18px] text-navy/50">{label}</dt>
              <dd className="whitespace-nowrap font-amount text-xs font-bold leading-[18px] text-ink-strong">{value}</dd>
              <dd className="flex items-center gap-0.5 text-xs leading-[18px] text-success">
                <ArrowUp className="size-3" aria-label="Up" />{change}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
