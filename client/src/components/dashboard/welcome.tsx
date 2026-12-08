import Image from "next/image";
import { card } from "@/components/wallet/sections";

/** Figma 18:338 (636x240). Holds the page's only h1. */
export function Welcome({ firstName }: { firstName: string }) {
  return (
    <section aria-labelledby="welcome" className={`${card} @container relative overflow-hidden pb-8 md:min-h-60`}>
      <div className="relative z-10 px-[37px] pt-[35px]">
        {/* TODO: greet by the user's local time of day. */}
        <p className="font-menu text-xs font-medium leading-[18px] text-navy">Good morning {firstName}</p>
        <h1 id="welcome" className="text-[28px] font-semibold leading-[normal] @min-[636px]:text-[36px]">
          <span className="block text-navy">Your Digital Value,</span>
          <span className="block text-brand">Simplified.</span>
        </h1>
        <p className="max-w-[310px] font-menu text-xs font-medium leading-[18px] text-navy">
          Buy and sell gift cards, trade crypto, and purchase airtime and data - all in one place.
        </p>
      </div>
      {/* Wider than the card on purpose: the card clips it. Hidden on phones, where it would cover the text. */}
      <Image
        src="/images/dashboard/hero-phone.png"
        alt=""
        width={753}
        height={565}
        sizes="753px"
        loading="eager"
        className="pointer-events-none absolute -right-[249px] -top-[43px] hidden h-[564.75px] w-[753px] max-w-none md:block"
      />
    </section>
  );
}
