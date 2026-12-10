import { FeaturedService } from "@/components/landing/featured-service";
import { Glow } from "@/components/landing/glow";
import { StepsTimeline } from "@/components/landing/steps-timeline";
import { cqw } from "@/lib/layout";

const px = (value: number) => cqw(value, 1440);

/**
 * "How Wallecta works" (Figma 53:5167 dark / 53:5247 light, 1440 x 1024). Same markup in both
 * themes. Built like Services: a full-bleed section with its own 1440px canvas, aligned to the
 * hero's 8.333cqw side margins. Heading at y=145, steps at y=206, featured card at y=430, section
 * height 1024 at 1440px. Mobile (Figma 65:421 to 65:465, dark only): centred header, three
 * centred steps in a row, then the featured card, the quote form as its own card and the artwork.
 */
export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="relative isolate overflow-x-clip bg-section lg:overflow-y-clip dark:max-lg:bg-transparent"
    >
      <div className="@container relative mx-auto max-w-[1440px]">
        {/* Dark only: "Ellipse 29" (864px, brand, layer blur 800 = CSS 400px) in the bottom-left corner. */}
        <Glow
          variant="strong"
          className="hidden dark:lg:block"
          style={{ left: px(-657), bottom: px(-734), width: px(864), height: px(864) }}
        />
        {/* Dark, below lg: Figma 65:375, 864px circle bleeding in from the left edge. */}
        <Glow
          variant="strong"
          className="hidden dark:max-lg:block"
          style={{ left: -681, top: 979, width: 864, height: 864 }}
        />

        <div className="relative px-4 pt-16 pb-8 sm:px-6 lg:px-[8.333cqw] lg:pt-[7.778cqw] lg:pb-[7.639cqw]">
          <p className="text-center text-base leading-5 uppercase text-eyebrow sm:text-xl lg:text-left lg:text-section-accent">
            How Wallecta works
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-3 text-center text-[min(48px,12vw)] leading-none font-bold sm:text-[48px] lg:mt-[13px] lg:text-left lg:text-[min(3.333cqw,48px)]"
          >
            Simple from
            <br className="sm:hidden" /> Start to finish.
          </h2>

          <StepsTimeline />
          <FeaturedService />
        </div>
      </div>
    </section>
  );
}
