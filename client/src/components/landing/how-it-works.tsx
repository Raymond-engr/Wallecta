import { FeaturedService } from "@/components/landing/featured-service";
import { Glow } from "@/components/landing/glow";
import { StepsTimeline } from "@/components/landing/steps-timeline";
import { cqw } from "@/lib/layout";

const px = (value: number) => cqw(value, 1440);

/**
 * "How Wallecta works" (Figma 53:5167 dark / 53:5247 light, 1440 x 1024). Same markup in both
 * themes. Built like Services: a full-bleed section with its own 1440px canvas, aligned to the
 * hero's 8.333cqw side margins. Heading at y=145, steps at y=206, featured card at y=430, section
 * height 1024 at 1440px.
 */
export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="relative isolate overflow-clip bg-section"
    >
      <div className="@container relative mx-auto max-w-[1440px]">
        {/* Dark only: "Ellipse 29" (864px, brand, layer blur 800 = CSS 400px) in the bottom-left corner. */}
        <Glow
          variant="strong"
          className="hidden dark:block"
          style={{ left: px(-657), bottom: px(-734), width: px(864), height: px(864) }}
        />

        <div className="relative px-6 py-16 lg:px-[8.333cqw] lg:pt-[7.778cqw] lg:pb-[7.639cqw]">
          <p className="text-sm leading-5 uppercase text-section-accent sm:text-xl">How Wallecta works</p>
          <h2
            id="how-it-works-heading"
            className="mt-[13px] text-[28px] leading-[1.1] font-bold sm:text-[40px] lg:text-[min(3.333cqw,48px)] lg:leading-none"
          >
            Simple from Start to finish.
          </h2>

          <StepsTimeline />
          <FeaturedService />
        </div>
      </div>
    </section>
  );
}
