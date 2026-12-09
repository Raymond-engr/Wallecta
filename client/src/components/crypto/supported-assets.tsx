import Image from "next/image";
import { Change } from "@/components/app/change";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { coins } from "./data";

const panel = cn(card, "border-[0.5px] border-brand/20");

/** Figma 36:387. */
export function SupportedAssets() {
  return (
    <section aria-labelledby="supported-assets" className={cn(panel, "@container min-h-[167px] px-3 py-2 min-[1400px]:px-[23px]")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="supported-assets" className="text-xs font-semibold leading-[18px] text-navy">Supported Assets</h2>
        <button type="button" className="text-[10px] text-brand">View all assets</button>
      </div>
      <ul className="mt-2 grid grid-cols-3 gap-1.5 @min-[500px]:grid-cols-6">
        {coins.map((c) => (
          <li key={c.symbol} className="flex h-28 min-w-0 flex-col rounded-xl border-[0.5px] border-brand/20 px-1 pb-2 pt-3 text-navy @min-[590px]:px-2.5">
            <div className="flex items-center gap-1">
              {c.icon && <Image src={c.icon} alt="" width={18} height={18} className="size-[18px] shrink-0 object-cover" />}
              <div className={cn("min-w-0", !c.icon && "mx-auto")}>
                <h3 className="truncate text-[10px] font-semibold leading-[18px]">{c.name}</h3>
                <p className="text-[8px]">{c.symbol}</p>
              </div>
            </div>
            <p className="font-amount text-[10px] font-bold leading-[18px]">{c.price}</p>
            <Change value={c.change} className="font-amount text-[10px] font-bold leading-[18px]" />
            <button type="button" aria-label={`Trade ${c.name}`} className="mt-auto h-6 rounded-md border-[0.5px] border-brand/20 bg-brand/5 text-xs font-semibold text-brand">
              Trade
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
