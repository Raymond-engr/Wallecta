import Image from "next/image";

/**
 * Brand panel (Figma "Frame 427318306", 686x976, radius 38, fill #2F2FE4).
 * Artwork positions are taken from the design in px against the 686px-wide
 * panel and converted to container-query width units, so the whole
 * composition scales with the panel and is simply clipped at the bottom.
 */
const PANEL_WIDTH = 686;
const cq = (px: number) => `${((px / PANEL_WIDTH) * 100).toFixed(3)}cqw`;

export function AuthShowcase() {
  return (
    <aside
      aria-hidden="true"
      className="@container relative hidden shrink-0 overflow-hidden rounded-panel bg-brand lg:sticky lg:top-6 lg:my-6 lg:block lg:h-[calc(100dvh-3rem)] lg:w-[47.64%] lg:max-w-[686px]"
    >
      {/* Background pattern: exported from Figma (see public/images/ASSETS.md). */}
      <div className="absolute inset-0 bg-[url('/images/auth/pattern-bg.png')] bg-cover bg-center" />

      {/* Stacking order matches the Figma layers: coin, coin, phone (top). */}
      <div
        className="absolute"
        style={{ left: cq(-18), top: cq(278), width: cq(298) }}
      >
        <Image
          src="/images/auth/coin-left.png"
          alt=""
          width={298}
          height={298}
          sizes="(min-width: 1440px) 298px, 21vw"
          className="h-auto w-full"
        />
      </div>

      <div
        className="absolute"
        style={{ left: cq(409), top: cq(599), width: cq(356) }}
      >
        <Image
          src="/images/auth/coin-right.png"
          alt=""
          width={356}
          height={356}
          sizes="(min-width: 1440px) 356px, 25vw"
          className="h-auto w-full"
        />
      </div>

      <div
        className="absolute"
        style={{ left: cq(-501), top: cq(254), width: cq(1690.667) }}
      >
        <Image
          src="/images/auth/phone.png"
          alt=""
          width={1691}
          height={1268}
          sizes="(min-width: 1440px) 1691px, 117vw"
          className="h-auto w-full max-w-none"
        />
      </div>
    </aside>
  );
}
