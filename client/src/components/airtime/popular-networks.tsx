import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { networks } from "./data";
import { NetworkLogo } from "./network-logo";
import { panel } from "./styles";
import { cn } from "@/lib/utils";

/** Figma 77:3412. Each tile opens the purchase panel with that network chosen. */
export function PopularNetworks() {
  return (
    <section aria-labelledby="popular-networks" className={cn(panel, "@container min-h-[170px] px-[15px] pb-3 pt-3.5")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="popular-networks" className="text-xs font-semibold leading-[18px] text-navy">Popular Networks</h2>
        {/* TODO: no "all networks" screen in Figma yet. */}
        <button type="button" className="flex items-center gap-1 text-[10px] text-brand">View all <ArrowRight className="size-3" aria-hidden /></button>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-[7px] @min-[330px]:grid-cols-4">
        {networks.map((network) => (
          <li key={network.id}>
            <Link
              href={`/airtime?tab=airtime&network=${network.id}#purchase`}
              className="flex h-[114px] flex-col items-center rounded-xl border-[0.5px] border-brand/20 px-1 pt-[22px] text-center text-black transition-colors hover:border-brand/50"
            >
              <NetworkLogo network={network} className="size-11" />
              <span className="mt-[11px] text-[10px] font-semibold leading-[18px]">{network.name}</span>
              <span className="text-[8px] leading-[normal]">{network.tagline}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
