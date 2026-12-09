import { Glow } from "@/components/landing/glow";
import { TestimonialCarousel } from "@/components/landing/testimonial-carousel";
import type { Testimonial } from "@/components/landing/testimonial-card";
import { TrustStats } from "@/components/landing/trust-stats";
import { cqw } from "@/lib/layout";

const px = (value: number) => cqw(value, 1440);

/** Replace with API data. Avatars are Figma 54:5368 / 54:5380 / 54:5392 (same photos in both frames). */
const testimonials: Testimonial[] = [
  {
    name: "Albert N.",
    avatar: "/images/landing/testimonials/albert.png",
    rating: 5,
    quote: ["“Super fast and easy!", "Gift card and get paid in", "seconds to minutes.”"],
  },
  {
    name: "Cosmos A.",
    avatar: "/images/landing/testimonials/cosmos.png",
    rating: 5,
    quote: ["Best platform to buy", "crypto in Nigeria, the rates", "are really competitive."],
  },
  {
    name: "Rita O.",
    avatar: "/images/landing/testimonials/rita.png",
    rating: 5,
    quote: ["“I love how simple it is", "to buy data and airtime,", "no stress at all”"],
  },
];

/**
 * "Trusted by millions" figures and customer testimonials (Figma 54:5326 dark / 54:5413 light,
 * 1440 x 1024). Same markup in both themes. Built like the other sections: a full-bleed
 * `bg-section` with its own 1440px canvas. Content is 1195px wide (x=122 to 1317), so the side
 * margin is 8.472cqw; the cards fill it. Figma centres the heading block, intro and figures at
 * x=703, 17px left of the canvas centre, so that block is nudged the same way from lg.
 * Vertical rhythm at 1440: eyebrow y=54, heading y=102, intro y=162, figures y=234, second
 * eyebrow y=379, heading y=413, cards y=530, arrows y=822, section height 1024.
 */
export function Testimonials() {
  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      className="relative isolate overflow-clip bg-section"
    >
      <div className="@container relative mx-auto max-w-[1440px]">
        {/* Dark only: "Ellipse 30" (top right) and "Ellipse 29" (bottom left), 864px, brand, blur 400px. */}
        <Glow
          variant="strong"
          className="hidden dark:block"
          style={{ right: px(-785), top: px(-692), width: px(864), height: px(864) }}
        />
        <Glow
          variant="strong"
          className="hidden dark:block"
          style={{ left: px(-673), bottom: px(-752), width: px(864), height: px(864) }}
        />

        <div className="relative px-6 py-16 lg:px-[8.472cqw] lg:pt-[3.75cqw] lg:pb-[10.694cqw]">
          <div className="text-center lg:-translate-x-[1.181cqw]">
            <p className="text-sm leading-4 font-semibold uppercase text-section-accent sm:text-base">
              Trusted by millions
            </p>
            <h2
              id="testimonials-heading"
              className="mt-6 text-[28px] leading-[1.1] font-bold sm:text-[40px] lg:mt-8 lg:text-[min(3.333cqw,48px)] lg:leading-none"
            >
              Real People. Real Transactions.
            </h2>
            <p className="mx-auto mt-3 max-w-[720px] text-base leading-5 text-section-accent">
              Join thousands of users who trust Wallecta with their digital value needs.
            </p>
            <TrustStats />
          </div>

          <div className="mt-16 lg:mt-[81px]">
            <p className="text-sm leading-4 font-semibold uppercase text-section-accent sm:text-base lg:pl-[3px]">
              What our users say
            </p>
            <h3 className="mt-[18px] text-[28px] leading-[1.1] font-semibold sm:text-4xl sm:leading-9">
              Trusted by people, loved for simplicity.
            </h3>
          </div>

          <div className="mt-8 lg:mt-[81px]">
            <TestimonialCarousel testimonials={testimonials} />
          </div>
        </div>
      </div>
    </section>
  );
}
