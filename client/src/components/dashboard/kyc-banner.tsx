import Image from "next/image";
import { ArrowRight } from "lucide-react";

/** Figma 18:297 (448x144). */
export function KycBanner() {
  return (
    <section aria-labelledby="kyc" className="relative min-h-36 overflow-hidden rounded-card bg-brand px-[17px] pb-[17px] pt-[22px] text-white shadow-[10px_10px_5px_0_rgba(0,0,0,0.02)]">
      <div className="relative z-10 sm:max-w-[min(292px,calc(100%-150px))]">
        <h2 id="kyc" className="text-base font-semibold leading-4">Complete your KYC Verifications</h2>
        <p className="mt-2 text-sm leading-[14px]">Get higher limits, better rates and full access to all services.</p>
        {/* TODO: start the KYC flow. */}
        <button type="button" className="mt-[15px] flex h-8 items-center gap-3.5 rounded-lg bg-white pl-[19px] pr-3.5 text-xs font-semibold text-brand">
          Verify Now <ArrowRight className="size-3" aria-hidden />
        </button>
      </div>
      <Image src="/images/dashboard/kyc-shield.png" alt="" width={154} height={163} className="pointer-events-none absolute -top-[9px] right-0.5 hidden h-[162.518px] w-[154px] object-cover sm:block" />
    </section>
  );
}
