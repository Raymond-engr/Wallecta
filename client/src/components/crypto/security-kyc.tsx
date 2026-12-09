import { ArrowRight, Check } from "lucide-react";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { tradeButton } from "./styles";

/** Figma 36:265. */
export function SecurityKyc() {
  return (
    <section aria-labelledby="security-kyc" className={cn(card, "min-h-[131px] px-[34px] py-4 text-navy")}>
      <div className="flex items-start justify-between gap-2">
        <h2 id="security-kyc" className="text-sm font-semibold leading-[14px]">Security &amp; KYC</h2>
        <span className="-mr-5 flex items-center gap-0.5 rounded-full bg-success/20 px-1 text-[8px] leading-[14px] text-success">
          <Check className="size-3" aria-hidden /> Verified
        </span>
      </div>
      <p className="max-w-[180px] text-[10px]">Your account is fully verified and secure for crypto transactions</p>
      <button type="button" className={cn(tradeButton, "mt-4 border-[0.5px] border-brand")}>
        Start Trading <ArrowRight className="size-4" aria-hidden />
      </button>
    </section>
  );
}
