import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { outlineButton } from "./styles";

/**
 * Figma 77:3257. The design also has a three-line tick list ("Identify verification", "Secure transactions",
 * "Full Platform access") placed below the card's 131px height, so it is clipped and not visible. Not built.
 */
export function SecurityNote() {
  return (
    <section aria-labelledby="security-note" className={cn(card, "relative min-h-[131px] overflow-hidden border-navy/[0.03] bg-brand px-1.5 pb-5 pt-[21px] text-white")}>
      {/* Same artwork as the gift-cards security image. */}
      <Image src="/images/gift-cards/security.png" alt="" width={92} height={69} className="pointer-events-none absolute left-[5px] top-4" />
      <div className="pl-[91px]">
        <h2 id="security-note" className="text-sm font-semibold leading-[14px]">Secured &amp; Verified</h2>
        <p className="mt-1.5 max-w-[222px] text-[10px]">
          Your transactions are protected with bank-level security and full KYC verification.
        </p>
        {/* TODO: start the KYC flow, as in dashboard/kyc-banner.tsx. */}
        <button type="button" className={cn(outlineButton, "mt-1.5 w-[182px] border-brand")}>
          Complete Verification <ArrowRight className="size-4" aria-hidden />
        </button>
      </div>
    </section>
  );
}
