import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { tradeButton } from "./styles";

/** Figma 36:258. */
export function TradePromo() {
  return (
    <section aria-labelledby="trade-promo" className="relative min-h-[202px] overflow-hidden rounded-card bg-brand px-[38px] py-[30px] text-white">
      <h2 id="trade-promo" className="relative max-w-[170px] text-sm font-semibold leading-[14px]">Trade Crypto with Confidence</h2>
      <p className="relative mt-4 max-w-[180px] text-[10px]">Advanced security, real-time rates and 24/7 support.</p>
      <button type="button" className={cn(tradeButton, "relative mt-4")}>
        Start Trading <ArrowRight className="size-4" aria-hidden />
      </button>
      {/* Same artwork as the gift cards shield, so the export is reused. */}
      <Image src="/images/gift-cards/security.png" alt="" width={204} height={153} className="pointer-events-none absolute right-[13px] top-[23px] hidden sm:block" />
    </section>
  );
}
