import { Glow } from "@/components/landing/glow";
import { cqw } from "@/lib/layout";

const px = (value: number) => cqw(value, 1440);

/**
 * Page-level glows (top-right and bottom-left). Positions are the Figma
 * coordinates on the 1440 x 1024 canvas; the bottom-left ones are anchored to
 * the bottom so they stay in the corner when the hero is taller (mobile).
 * Light and dark use different circles, as in the two Figma frames.
 *
 * Dark below lg follows the mobile frame (65:357) instead: one 864px circle bleeding in from the
 * left edge behind the phone, in fixed pixels (the frame's y minus the status bar it does not
 * have on the web).
 */
export function LandingGlows() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      {/* Light: "Ellipse 61" x2 (500px) */}
      <Glow
        variant="soft"
        className="dark:hidden"
        style={{ left: px(1208), top: px(-349), width: px(500), height: px(500) }}
      />
      <Glow
        variant="soft"
        className="dark:hidden"
        style={{ left: px(-210), bottom: px(-273), width: px(500), height: px(500) }}
      />

      {/* Dark: "Ellipse 30" x2 (864px) */}
      <Glow
        variant="strong"
        className="hidden dark:lg:block"
        style={{ left: px(1174), top: px(-633), width: px(864), height: px(864) }}
      />
      <Glow
        variant="strong"
        className="hidden dark:lg:block"
        style={{ left: px(-595), bottom: px(-674), width: px(864), height: px(864) }}
      />

      {/* Dark, mobile and tablet */}
      <Glow
        variant="strong"
        className="hidden dark:max-lg:block"
        style={{ left: -692, top: 262, width: 864, height: 864 }}
      />
    </div>
  );
}
