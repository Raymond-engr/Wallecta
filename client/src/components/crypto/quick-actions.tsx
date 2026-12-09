import { ArrowDown, ArrowLeftRight, ArrowRight, ArrowUp, Download, History, Upload } from "lucide-react";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";

const solid = "bg-brand text-white";
const soft = "bg-brand/10 text-brand";
const actions = [
  { label: "Buy Crypto", icon: ArrowUp, tone: solid },
  { label: "Sell Crypto", icon: ArrowDown, tone: solid },
  { label: "Convert", icon: ArrowLeftRight, tone: soft },
  { label: "Deposit", icon: Download, tone: soft },
  { label: "Withdraw", icon: Upload, tone: soft },
  { label: "Crypto History", icon: History, tone: soft },
];

/** Figma 36:214. */
export function QuickActions() {
  return (
    <section aria-labelledby="crypto-actions" className={cn(card, "min-h-[308px] px-[17px] pb-5 pt-[13px]")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="crypto-actions" className="text-xs font-semibold leading-[18px]">Quick Actions</h2>
        <button type="button" className="flex items-center gap-1 text-[10px] text-brand">View all <ArrowRight className="size-3" aria-hidden /></button>
      </div>
      <ul className="mt-1.5 grid grid-cols-3 gap-x-[18px] gap-y-[18px]">
        {actions.map(({ label, icon: Icon, tone }) => (
          <li key={label}>
            <button type="button" className="flex h-[115px] w-full flex-col items-center justify-center gap-2 rounded-card border-[0.5px] border-brand/10 bg-brand/[0.02] text-[10px]">
              <span className={cn("grid size-12 place-items-center rounded-full", tone)}><Icon className="size-5" aria-hidden /></span>
              {label}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
