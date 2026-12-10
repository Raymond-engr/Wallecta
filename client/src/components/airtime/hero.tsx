import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { outlineButton, outlined, primaryButton } from "./styles";

/** Figma 77:3362. Holds the page's only h1. The buttons switch the purchase panel's tab (see page.tsx). */
export function AirtimeHero() {
  return (
    <header className={cn(outlined, "min-h-40 px-5 pb-5 pt-2.5 sm:px-[37px]")}>
      <p className="font-menu text-xs font-medium leading-[18px] text-brand">Airtime &amp; Data</p>
      <h1 className="mt-[9px] text-[28px] font-semibold leading-7 text-navy">Airtime &amp; Data</h1>
      <p className="mt-[7px] max-w-[260px] text-[10px]">
        Stay Connected. Top up airtime or buy data for all major networks in Nigeria and beyond.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link href="/airtime?tab=airtime#purchase" className={cn(primaryButton, "w-40")}>
          Buy Airtime <ArrowRight className="size-4" aria-hidden />
        </Link>
        <Link href="/airtime?tab=data#purchase" className={cn(outlineButton, "w-40")}>
          Buy Data <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </header>
  );
}
