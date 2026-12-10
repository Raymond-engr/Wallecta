import Image from "next/image";
import { Glow } from "@/components/landing/glow";
import { cqw } from "@/lib/layout";

/**
 * Hero artwork stage (Figma 18:892 light / 18:956 dark; the artwork layers are identical in both).
 * The phone and the two coins are the same files the login panel uses (public/images/auth/).
 *
 * Two compositions share one set of images; each layer carries its position as CSS variables
 * and picks one set with the `lg:` prefix.
 * - From lg (desktop): the Figma canvas is 1440 x 1024 and the artwork lives in the 940 x 840 box
 *   starting at (500, 100). The stage is its own @container, so the `--d*` values (cqw of that
 *   940px box) scale with its width and the stage is pinned to the right of the hero.
 * - Below lg (mobile frame 65:357, 402px wide, also used for tablet): a 830px tall stage whose
 *   layers sit at fixed pixel offsets from the horizontal centre (`--m*`, Figma x minus 201). The
 *   phone is drawn at its full 1107px width and cropped by the page, exactly like the frame.
 *
 * Stacking matches Figma: coin, coin, glow, phone, bitcoin coin (top).
 */
const STAGE_WIDTH = 940;
const px = (value: number) => cqw(value, STAGE_WIDTH);

const CENTER = 201; // half of the 402px mobile frame
const mobile = (left: number, top: number, width: number) => ({
  "--ml": `calc(50% + ${left - CENTER}px)`,
  "--mt": `${top}px`,
  "--mw": `${width}px`,
});
const desktop = (left: number, top: number, width: number) => ({
  "--dl": px(left),
  "--dt": px(top),
  "--dw": px(width),
});
const place = (
  m: [left: number, top: number, width: number],
  d: [left: number, top: number, width: number],
) => ({ ...mobile(...m), ...desktop(...d) }) as React.CSSProperties;

const layer =
  "absolute left-(--ml) top-(--mt) w-(--mw) lg:left-(--dl) lg:top-(--dt) lg:w-(--dw)";

export function HeroArt() {
  return (
    <div className="@container relative -mt-16 h-[830px] w-full lg:absolute lg:top-[6.944cqw] lg:right-0 lg:mt-0 lg:aspect-[940/840] lg:h-auto lg:w-[65.278cqw]">
      {/* Right coin ("image 20"). Same image in both themes: the dark tint is the glow above it. */}
      <div className={layer} style={place([246, 207, 356], [570, 195, 356])}>
        <Image
          src="/images/auth/coin-right.png"
          alt=""
          width={356}
          height={356}
          sizes="(min-width: 1440px) 356px, (min-width: 1024px) 25vw, 356px"
          className="h-auto w-full"
        />
      </div>

      {/* Left coin */}
      <div className={layer} style={place([-122, 30, 298], [238, 18, 298])}>
        <Image
          src="/images/auth/coin-left.png"
          alt=""
          width={298}
          height={298}
          sizes="(min-width: 1440px) 298px, (min-width: 1024px) 21vw, 298px"
          className="h-auto w-full"
        />
      </div>

      {/* Glow behind the phone: "Ellipse 61" (light) / "Ellipse 60" (dark) are identical. The
          mobile frame has no such glow, so it only shows from lg. */}
      <Glow
        variant="soft"
        className="max-lg:hidden"
        style={{ left: px(334), top: px(151), width: px(500), height: px(500) }}
      />

      {/* Phone mockup (same artwork as the login panel, drawn at 1106 x 830) */}
      <div className={layer} style={place([-352, 0, 1106.667], [17, 6, 1106.667])}>
        <Image
          src="/images/auth/phone.png"
          alt="Wallecta app home screen showing the wallet balance and services"
          width={2400}
          height={1800}
          sizes="(min-width: 1440px) 1107px, (min-width: 1024px) 77vw, 1107px"
          preload
          className="h-auto w-full max-w-none"
        />
      </div>

      {/* Bitcoin coin ("image 19") */}
      <div className={layer} style={place([229, 562, 283], [553, 550, 283])}>
        <Image
          src="/images/landing/coin-bitcoin.png"
          alt=""
          width={283}
          height={283}
          sizes="(min-width: 1440px) 283px, (min-width: 1024px) 20vw, 283px"
          className="h-auto w-full"
        />
      </div>
    </div>
  );
}
