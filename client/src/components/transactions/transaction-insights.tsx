import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { SecurityReminder } from "./security-reminder";
import { TransactionBreakdown } from "./transaction-breakdown";
import { VolumeChart } from "./volume-chart";

/** Figma 76:2618 (420x887). Gaps between the three cards: 29 (header), 12, 21. */
export function TransactionInsights() {
  return (
    <aside
      aria-labelledby="transaction-insights"
      className={cn(card, "min-h-[887px] bg-surface px-[23px] pb-[26px] pt-6 border-navy/5")}
    >
      <div className="flex h-9 items-center justify-between gap-2">
        <h2 id="transaction-insights" className="pl-5 text-base font-semibold leading-4 text-navy">
          Transaction Insights
        </h2>
        <select
          aria-label="Insights period"
          defaultValue="30d"
          className="h-9 w-[120px] shrink-0 appearance-none rounded-lg border-[0.5px] border-brand/10 bg-transparent pl-[23px] text-[10px] text-navy/60"
        >
          <option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option>
          <option value="90d">Last 90 days</option>
        </select>
      </div>
      <div className="mt-[29px] grid grid-cols-1 gap-3">
        <VolumeChart />
        <TransactionBreakdown />
      </div>
      <SecurityReminder />
    </aside>
  );
}
