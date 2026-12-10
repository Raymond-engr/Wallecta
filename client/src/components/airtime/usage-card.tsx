import { ChartNoAxesColumn, Wifi } from "lucide-react";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { usage } from "./data";

const tile = "rounded-xl border-[0.5px] border-brand/5 bg-brand/5 px-[17px] pb-4 pt-5";

/** Figma 77:3175. */
export function UsageCard() {
  const percent = Math.round((usage.usedGb / usage.totalGb) * 100);
  return (
    <section aria-labelledby="usage" className={cn(card, "min-h-[260px] px-5 pb-5 pt-[18px] text-navy")}>
      <h2 id="usage" className="text-xs font-semibold leading-[18px] text-black">Your Usage</h2>
      <div className="mt-[10px] grid grid-cols-1 gap-4 min-[420px]:grid-cols-2 xl:grid-cols-1 min-[1400px]:grid-cols-2">
        <div className={tile}>
          <span className="grid size-8 place-items-center rounded-full bg-brand/5 text-brand"><ChartNoAxesColumn className="size-4" aria-hidden /></span>
          <p className="mt-2 text-[10px] font-semibold">Airtime Balance</p>
          <p className="font-amount text-sm font-bold leading-[27px]">{usage.airtimeBalance}</p>
          <p className="text-[10px]">{usage.lastTopUp}</p>
        </div>
        <div className={tile}>
          <span className="grid size-8 place-items-center rounded-full bg-brand/5 text-brand"><Wifi className="size-4" aria-hidden /></span>
          {/* The design repeats "Airtime Balance" here; this tile is the data balance. */}
          <p className="mt-2 text-[10px] font-semibold">Data Balance</p>
          <p className="font-amount text-sm font-bold leading-[27px]">{usage.dataBalance}</p>
          <p className="text-[10px]">{usage.validUntil}</p>
        </div>
      </div>
      <div className="mt-4">
        <div className="flex items-end justify-between gap-2 text-[10px] font-semibold leading-[18px] text-black">
          <p>Data usage</p>
          <p>{usage.usedGb} GB/{usage.totalGb}GB</p>
        </div>
        <div className="mt-1 flex items-center gap-2.5">
          <div
            role="progressbar"
            aria-label="Data used"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="h-5 min-w-0 flex-1 rounded-full bg-brand/5"
          >
            <div className="h-full rounded-full bg-brand" style={{ width: `${percent}%` }} />
          </div>
          <p className="w-9 text-xs font-semibold leading-[18px] text-black/50">{percent}%</p>
        </div>
      </div>
    </section>
  );
}
