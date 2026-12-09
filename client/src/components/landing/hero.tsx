import Link from "next/link";
import { HeroArt } from "@/components/landing/hero-art";
import { HeroFeatures } from "@/components/landing/hero-features";
import { Button } from "@/components/ui/button";

/**
 * Hero (Figma 18:892 light / 18:956 dark). Colours come from themed tokens, so
 * one markup serves both themes. Type scales with the 1440px canvas from lg up
 * and is exact at 1440px.
 */
export function Hero() {
  return (
    <main id="main" className="px-6 pt-12 pb-16 lg:px-[8.333cqw] lg:pt-[77px]">
      <div className="relative z-10">
        <p className="mb-5 text-sm leading-5 text-eyebrow uppercase sm:text-xl">
          The all-in-one digital value platform
        </p>

        <h1 className="text-[34px] leading-[normal] font-bold sm:text-[56px] lg:text-[min(5cqw,72px)]">
          <span className="block">Your Digital</span>
          <span className="block">
            Value, <span className="text-brand">Simplified.</span>
          </span>
        </h1>

        <p className="mt-4 max-w-[34rem] text-base leading-5 lg:mt-0 lg:max-w-[min(34rem,40cqw)]">
          Trade gift cards, buy and sell crypto, and purchase airtime and data
          {/* Figma's line break only fits at the full 1440px layout */}
          <br className="max-[1439px]:hidden" /> from one simple platform.
        </p>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:gap-6">
          {/* TODO: point at the real routes/sections as those pages are built. */}
          <Button asChild variant="cta" className="w-full sm:w-[200px]">
            <Link href="/signup">Get Started</Link>
          </Button>
          <Button asChild variant="ctaOutline" className="w-full sm:w-[200px]">
            <Link href="#services">Explore Services</Link>
          </Button>
        </div>

        <HeroFeatures />
      </div>

      <HeroArt />
    </main>
  );
}
