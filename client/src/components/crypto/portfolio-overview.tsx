import Image from "next/image";
import { Change } from "@/components/app/change";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { allocation } from "./data";

const panel = cn(card, "border-[0.5px] border-brand/20");

/** Figma 36:520. */
export function PortfolioOverview() {
  return (
    <section aria-labelledby="portfolio-overview" className={cn(panel, "min-h-[273px] rounded-xl px-1.5 py-2 text-navy")}>
      <h2 id="portfolio-overview" className="px-2 text-xs font-semibold leading-[18px]">Portfolio Overview</h2>
      <div className="relative mx-auto mt-0.5 grid size-[87px] place-content-center justify-items-center">
        <Image src="/images/crypto/portfolio-ring.svg" alt="" fill />
        <p className="relative text-center text-[10px] text-navy/50">
          Total Value
          <span className="block font-menu text-xs font-bold leading-[18px] text-navy">$2,450.32</span>
        </p>
        <Change value={2.7} className="relative text-xs" />
      </div>
      <ul className="mx-auto mt-2.5 max-w-60 text-[10px]">
        {allocation.map((a) => (
          <li key={a.name} className="grid h-[30px] grid-cols-[6px_minmax(0,1fr)_36px_36px] items-center gap-x-1.5">
            <span className={cn("size-1.5 rounded-full", a.dot)} aria-hidden />
            <span>{a.name}</span>
            <span className="text-right">{a.share}</span>
            <span className="text-right">{a.share}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
