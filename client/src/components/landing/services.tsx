import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Glow } from "@/components/landing/glow";
import { ServiceCard } from "@/components/landing/service-card";
import { cqw } from "@/lib/layout";
import { cn } from "@/lib/utils";

const px = (value: number) => cqw(value, 1440);

/** Gift-card and coin art get Figma's soft drop shadow, which follows the image's alpha. */
const artShadow = "drop-shadow-[5px_10px_5px_rgba(0,0,0,0.05)]";

/**
 * "Our services" (Figma 50:5104 dark / 50:5134 light, 1440 x 1024; mobile 65:402 to 65:417, dark
 * only). Same layout in both themes; colours come from the themed tokens. The section is
 * full-bleed (its own background) with a 1440px canvas inside, aligned to the hero's 8.333cqw
 * side margins. Cards sit in three columns from lg, two from md (the third centred below) and
 * stack, centred, on mobile, where the header is centred as well. "View all Services" is next to
 * the eyebrow from lg and under the cards below it (the mobile frame leaves it out; it is kept so
 * no link disappears).
 *
 * Positions inside each card are Figma coordinates minus the 1px card border, as a share of the
 * card's 385px inner width (cqw). The gift-card art sits 12px right and 16px lower in the dark frame.
 */
export function Services() {
  return (
    <section id="services" aria-labelledby="services-heading" className="relative isolate overflow-x-clip bg-section lg:overflow-y-clip dark:max-lg:bg-transparent">
      <div className="@container relative mx-auto max-w-[1440px]">
        {/* Dark only: "Ellipse 29" (864px, brand, layer blur 800 = CSS 400px) in the bottom-left corner. */}
        <Glow
          variant="strong"
          className="hidden dark:lg:block"
          style={{ left: px(-641), bottom: px(-726), width: px(864), height: px(864) }}
        />
        {/* Dark, below lg: Figma 65:364, 864px circle bleeding in from the left edge. */}
        <Glow
          variant="strong"
          className="hidden dark:max-lg:block"
          style={{ left: -667, top: 107, width: 864, height: 864 }}
        />

        <div className="relative px-4 pt-11 pb-12 sm:px-6 lg:px-[8.333cqw] lg:pt-[7.778cqw] lg:pb-[9.583cqw]">
          <p className="text-center text-base leading-5 text-eyebrow uppercase sm:text-xl lg:h-6 lg:text-left lg:text-section-accent">
            Our services
          </p>

          <h2
            id="services-heading"
            className="mx-auto mt-1.5 max-w-[554px] text-center text-[34px] leading-[normal] font-bold sm:text-[40px] lg:mx-0 lg:mt-[9px] lg:max-w-[38.472cqw] lg:text-left lg:text-[min(3.333cqw,48px)] lg:leading-none"
          >
            Everything you
            <br className="sm:hidden" /> need to move
            <br className="sm:hidden" /> digital value.
          </h2>

          <p className="mx-auto mt-4 max-w-[266px] text-center text-base leading-5 sm:max-w-[500px] lg:mx-0 lg:mt-5 lg:text-left">
            Trade gift cards, buy and sell crypto, and purchase airtime and data, all from one
            digital platform.
          </p>

          <ul className="mt-9 grid grid-cols-1 justify-items-center gap-6 md:grid-cols-2 md:[&>li:last-child]:col-span-2 lg:mt-[65px] lg:grid-cols-3 lg:gap-5 lg:[&>li:last-child]:col-span-1">
            <li className="flex w-full justify-center">
              <ServiceCard
                title="Trade Gift Cards"
                description="Sell your gift cards and receive a competitive rate through a simple trading process."
                cta="Trade Gift Cards"
                href="/gift-cards"
                art={
                  <Image
                    src="/images/gift-cards/hero.png"
                    alt=""
                    width={1134}
                    height={944}
                    sizes="(min-width: 1440px) 235px, (min-width: 1024px) 17vw, 235px"
                    className={cn(
                      "absolute top-[8.571cqw] left-[16.364cqw] h-auto w-[61.039cqw] max-w-none lg:dark:top-[12.727cqw] lg:dark:left-[19.481cqw]",
                      artShadow,
                    )}
                  />
                }
              />
            </li>
            <li className="flex w-full justify-center">
              <ServiceCard
                title="Buy & Sell Crypto"
                description="Sell your gift cards and receive a competitive rate through a simple trading process."
                cta="Trade Crypto"
                href="/crypto"
                art={
                  <Image
                    src="/images/landing/coin-bitcoin.png"
                    alt=""
                    width={1024}
                    height={1024}
                    sizes="(min-width: 1440px) 283px, (min-width: 1024px) 20vw, 283px"
                    className={cn(
                      "absolute top-[-4.156cqw] left-[13.766cqw] h-auto w-[73.506cqw] max-w-none",
                      artShadow,
                    )}
                  />
                }
              />
            </li>
            <li className="flex w-full justify-center">
              <ServiceCard
                title="Airtime and Data"
                description="Sell your gift cards and receive a competitive rate through a simple trading process."
                cta="Buy Airtime and Data"
                href="/airtime"
                art={
                  <Image
                    src="/images/landing/service-airtime.png"
                    alt=""
                    width={176}
                    height={176}
                    sizes="(min-width: 1440px) 176px, (min-width: 1024px) 13vw, 176px"
                    className="absolute top-[9.091cqw] left-[24.156cqw] h-auto w-[45.714cqw] max-w-none"
                  />
                }
              />
            </li>
          </ul>

          {/* TODO: no all-services page is designed yet; this sends visitors to sign up. */}
          <Link
            href="/signup"
            className="mt-8 flex items-center justify-center gap-3 text-base leading-5 text-section-accent sm:text-lg lg:absolute lg:top-[7.778cqw] lg:right-[8.333cqw] lg:mt-0 lg:gap-12 lg:text-xl"
          >
            View all Services
            <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-6" />
          </Link>
        </div>
      </div>
    </section>
  );
}
