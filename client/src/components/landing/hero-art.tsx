import Image from "next/image";
import { Glow } from "@/components/landing/glow";
import { cqw } from "@/lib/layout";

/**
 * Hero artwork stage (Figma 18:892 light / 18:956 dark; the artwork layers are identical in both).
 * The phone and the two coins are the same files the login panel uses (public/images/auth/). Figma canvas is 1440 x 1024; the artwork lives in the
 * 940 x 840 box starting at (500, 100). Coordinates below are relative to that
 * box. The stage is its own @container so everything scales with its width:
 * on lg+ it is pinned to the right of the hero, below lg it sits under the copy.
 *
 * Stacking matches Figma: coin, coin, glow, phone, bitcoin coin (top).
 */
const STAGE_WIDTH = 940;
const px = (value: number) => cqw(value, STAGE_WIDTH);

export function HeroArt() {
  return (
    <div
      className="@container relative mx-auto mt-14 aspect-[940/840] w-full max-w-[640px] lg:absolute lg:top-[6.944cqw] lg:right-0 lg:mx-0 lg:mt-0 lg:w-[65.278cqw] lg:max-w-none"
    >
      {/* Right coin ("image 20"). Same image in both themes: the dark tint is the glow above it. */}
      <div className="absolute" style={{ left: px(570), top: px(195), width: px(356) }}>
        <Image
          src="/images/auth/coin-right.png"
          alt=""
          width={356}
          height={356}
          sizes="(min-width: 1440px) 356px, 25vw"
          className="h-auto w-full"
        />
      </div>

      {/* Left coin */}
      <div className="absolute" style={{ left: px(238), top: px(18), width: px(298) }}>
        <Image
          src="/images/auth/coin-left.png"
          alt=""
          width={298}
          height={298}
          sizes="(min-width: 1440px) 298px, 21vw"
          className="h-auto w-full"
        />
      </div>

      {/* Glow behind the phone: "Ellipse 61" (light) / "Ellipse 60" (dark) are identical */}
      <Glow
        variant="soft"
        style={{ left: px(334), top: px(151), width: px(500), height: px(500) }}
      />

      {/* Phone mockup (same artwork as the login panel, drawn at 1106 x 830) */}
      <div className="absolute" style={{ left: px(17), top: px(6), width: px(1106.667) }}>
        <Image
          src="/images/auth/phone.png"
          alt="Wallecta app home screen showing the wallet balance and services"
          width={2400}
          height={1800}
          sizes="(min-width: 1440px) 1107px, 118vw"
          preload
          className="h-auto w-full max-w-none"
        />
      </div>

      {/* Bitcoin coin ("image 19") */}
      <div className="absolute" style={{ left: px(553), top: px(550), width: px(283) }}>
        <Image
          src="/images/landing/coin-bitcoin.png"
          alt=""
          width={283}
          height={283}
          sizes="(min-width: 1440px) 283px, 20vw"
          className="h-auto w-full"
        />
      </div>
    </div>
  );
}
