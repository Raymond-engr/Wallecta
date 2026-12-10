import Link from "next/link";
import { HeroArt } from "@/components/landing/hero-art";
import { HeroFeatures } from "@/components/landing/hero-features";
import { Button } from "@/components/ui/button";

/**
 * Hero (Figma 18:892 light / 18:956 dark; mobile 65:357, 402px wide, dark only). Colours come
 * from themed tokens, so one markup serves both themes. Below lg everything is centred and
 * stacked as in the mobile frame (tablet is the same layout with larger type); from lg it is
 * left-aligned and the type scales with the 1440px canvas, exact at 1440px.
 */
export function Hero() {
  return (
    <main
      id="main"
      className="px-4 pt-[42px] sm:px-6 sm:pt-14 lg:px-[8.333cqw] lg:pt-[77px] lg:pb-16"
    >
      <div className="relative z-10 flex flex-col items-center text-center lg:block lg:text-left">
        <p className="mb-2.5 max-w-[288px] text-base leading-5 text-eyebrow uppercase sm:mb-4 sm:max-w-none sm:text-xl lg:mb-5">
          The all-in-one digital value platform
        </p>

        <h1 className="text-[42px] leading-[normal] font-extrabold sm:text-[56px] lg:text-[min(5cqw,72px)] lg:font-bold">
          <span className="block">Your Digital</span>
          <span className="block">
            Value,
            {/* Mobile and tablet break here ("Simplified." gets its own line, as in the frame). */}
            <br className="lg:hidden" /> <span className="text-brand">Simplified.</span>
          </span>
        </h1>

        <p className="mt-[18px] max-w-[34rem] text-base leading-5 sm:mt-3 lg:mt-0 lg:max-w-[min(34rem,40cqw)]">
          Trade gift cards, buy and sell crypto,
          <br className="sm:hidden" /> and purchase airtime and data
          {/* Figma's desktop line break only fits at the full 1440px layout; mobile has its own. */}
          <br className="sm:max-[1439px]:hidden" /> from one simple platform.
        </p>

        <div className="mt-[22px] flex flex-col items-center gap-2 sm:mt-6 sm:flex-row sm:justify-center sm:gap-6 lg:justify-start">
          {/* TODO: point at the real routes/sections as those pages are built. */}
          <Button asChild variant="cta" className="h-12 w-40 sm:h-14 sm:w-[200px]">
            <Link href="/signup">Get Started</Link>
          </Button>
          <Button asChild variant="ctaOutline" className="h-12 w-40 sm:h-14 sm:w-[200px]">
            <Link href="#services">Explore Services</Link>
          </Button>
        </div>

        <HeroFeatures />
      </div>

      <HeroArt />
    </main>
  );
}
