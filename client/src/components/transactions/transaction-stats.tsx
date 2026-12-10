import { Check, Coins, History, X, type LucideIcon } from "lucide-react";
import { Change } from "@/components/app/change";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";

type Stat = { label: string; value: string; change: number; badge: string; icon: LucideIcon };

// Sample values from the design; replace with API data. The design repeats "Total Volume" and the same
// amount on all four cards (the icons suggest total, successful, pending and failed): confirm the copy.
const stats: Stat[] = [
  { label: "Total Volume", value: "₦2,450,320.00", change: 12.5, badge: "bg-brand", icon: Coins },
  { label: "Total Volume", value: "₦2,450,320.00", change: 12.5, badge: "bg-success", icon: Check },
  { label: "Total Volume", value: "₦2,450,320.00", change: 12.5, badge: "bg-pending", icon: History },
  { label: "Total Volume", value: "₦2,450,320.00", change: 12.5, badge: "bg-danger", icon: X },
];

/** Figma 76:2937. Four 160x100 cards, 8px apart; two per row on narrow containers. */
export function TransactionStats() {
  return (
    <section aria-labelledby="transaction-stats" className="@container">
      <h2 id="transaction-stats" className="sr-only">
        Transaction summary
      </h2>
      <ul className="grid grid-cols-2 gap-2 @min-[620px]:grid-cols-4">
        {stats.map(({ label, value, change, badge, icon: Icon }, i) => (
          <li key={i} className={cn(card, "flex min-h-[100px] items-start gap-[11px] overflow-hidden px-[9px] pt-[13px]")}>
            <span aria-hidden className={cn("grid size-8 shrink-0 place-items-center rounded-full text-white", badge)}>
              <Icon className="size-4" strokeWidth={1.5} />
            </span>
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-[10px] leading-[normal] text-navy">{label}</p>
              <p className="whitespace-nowrap font-amount text-xs font-bold leading-[18px] text-navy">{value}</p>
              <Change value={change} className="text-xs leading-[18px]" />
              <p className="text-[10px] leading-[normal] text-navy/50">vs. last 30 Days</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
