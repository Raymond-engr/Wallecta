import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { dataPlans, networkById } from "./data";
import { NetworkLogo } from "./network-logo";
import { panel } from "./styles";

/** Figma 77:3441. "Buy" opens the purchase panel on the Data tab with the plan chosen. */
export function PopularDataPlans() {
  return (
    <section aria-labelledby="popular-plans" className={cn(panel, "min-h-[170px] px-3 pb-3 pt-2.5")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="popular-plans" className="text-[10px] font-semibold leading-[18px] text-navy">Popular Data Plans</h2>
        {/* TODO: no "all plans" screen in Figma yet. */}
        <button type="button" className="flex items-center gap-1 text-[10px] text-brand">View all <ArrowRight className="size-3" aria-hidden /></button>
      </div>
      <ul className="mt-1.5 grid gap-1.5">
        {dataPlans.map(({ id, network, size, validity, price }) => {
          const { name } = networkById[network];
          return (
            <li key={id} className="flex h-[27px] items-center gap-1.5">
              <NetworkLogo network={networkById[network]} className="size-[22px]" />
              <div className="min-w-0 flex-1 text-[8px] leading-[normal]">
                <p className="font-semibold leading-[13px] text-navy">{`${size} - ${validity}`}</p>
                <p className="mt-0.5 flex items-center gap-1 text-black">
                  {name}
                  <span className="h-[7px] w-px bg-black/30" aria-hidden />
                  <span><b className="font-bold">₦</b>{price.slice(1)}</span>
                </p>
              </div>
              <Link
                href={`/airtime?tab=data&network=${network}&plan=${id}#purchase`}
                aria-label={`Buy ${size} ${name} data plan for ${price}`}
                className="grid h-[18px] w-9 shrink-0 place-items-center rounded bg-brand text-[8px] font-semibold text-white transition-colors hover:bg-brand-hover"
              >
                Buy
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
