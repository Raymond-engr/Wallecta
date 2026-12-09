import { ArrowRight } from "lucide-react";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";

const panel = cn(card, "border-[0.5px] border-brand/20");

/** Figma 36:376. Holds the page's only h1. */
export function Hero() {
  const button = "flex h-12 w-[180px] items-center justify-between rounded-lg border border-brand pl-5 pr-[19px] text-base font-semibold";
  return (
    <header className={cn(panel, "flex min-h-40 flex-wrap items-center gap-x-6 gap-y-4 px-5 py-2 sm:px-[37px]")}>
      <div className="w-[270px] max-w-full">
        <p className="font-menu text-xs font-medium leading-[18px] text-navy">Crypto</p>
        <h1 className="mt-[9px] text-[28px] font-semibold leading-[34px] text-navy">
          Buy Sell &amp; Trade <span className="block text-brand">Cryptocurrency</span>
        </h1>
        <p className="mt-0.5 max-w-[270px] text-[10px]">
          Access top cryptocurrencies, competitive rates and secure transactions - all in one place.
        </p>
      </div>
      <div className="grid gap-[9px] sm:ml-auto min-[1400px]:mr-[68px]">
        <button type="button" className={cn(button, "bg-brand text-white")}>
          Buy Crypto <ArrowRight className="size-4" aria-hidden />
        </button>
        <button type="button" className={cn(button, "bg-white text-brand")}>
          Sell Crypto <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>
    </header>
  );
}
