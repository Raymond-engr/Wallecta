"use client";

import { useId, useRef } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { TestimonialCard, type Testimonial } from "@/components/landing/testimonial-card";

/** Round arrow buttons (Figma 54:5405 dark / 54:5490 light: 48px, 12px apart). */
const arrowButton =
  "grid size-12 place-items-center rounded-full border border-transparent bg-white text-brand shadow-[5px_10px_5px_rgba(0,0,0,0.05)] transition-colors hover:bg-feature dark:border-brand dark:bg-nav-surface dark:text-white dark:hover:bg-brand/20";

/**
 * The cards in a scroll-snap track plus the previous / next buttons. From xl the track is a
 * three-column grid (all three cards fit, as in Figma); below it the cards keep their 385px
 * width and scroll sideways. The buttons move the track by one card and wrap around at the ends.
 * While every card is visible (1440px with three testimonials) they have nothing to scroll.
 */
export function TestimonialCarousel({ testimonials }: { testimonials: readonly Testimonial[] }) {
  const trackId = useId();
  const trackRef = useRef<HTMLUListElement>(null);

  function scrollByCard(direction: 1 | -1) {
    const track = trackRef.current;
    const card = track?.firstElementChild;
    if (!track || !card) return;

    const gap = Number.parseFloat(getComputedStyle(track).columnGap) || 0;
    const step = card.getBoundingClientRect().width + gap;
    const atStart = track.scrollLeft <= 1;
    const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 1;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let left = track.scrollLeft + direction * step;
    if (direction === 1 && atEnd) left = 0;
    if (direction === -1 && atStart) left = track.scrollWidth;

    track.scrollTo({ left, behavior: reduceMotion ? "auto" : "smooth" });
  }

  return (
    <div role="region" aria-roledescription="carousel" aria-label="Customer testimonials">
      <ul
        id={trackId}
        ref={trackRef}
        className="-mx-4 -my-4 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 py-4 [scrollbar-width:none] scroll-px-4 sm:-mx-6 sm:px-6 sm:scroll-px-6 lg:-mx-[8.472cqw] lg:px-[8.472cqw] lg:scroll-px-[8.472cqw] xl:mx-0 xl:grid xl:grid-cols-3 xl:overflow-visible xl:px-0 [&::-webkit-scrollbar]:hidden"
      >
        {testimonials.map((testimonial) => (
          <li
            key={testimonial.name}
            className="w-[min(385px,calc(100cqw-2rem))] shrink-0 snap-start sm:w-[min(385px,calc(100cqw-3rem))] xl:w-auto"
          >
            <TestimonialCard testimonial={testimonial} />
          </li>
        ))}
      </ul>

      <div className="mt-8 flex justify-center gap-3">
        <button
          type="button"
          aria-label="Previous testimonials"
          aria-controls={trackId}
          onClick={() => scrollByCard(-1)}
          className={arrowButton}
        >
          <ArrowLeft aria-hidden="true" strokeWidth={1.5} className="size-6" />
        </button>
        <button
          type="button"
          aria-label="Next testimonials"
          aria-controls={trackId}
          onClick={() => scrollByCard(1)}
          className={arrowButton}
        >
          <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-6" />
        </button>
      </div>
    </div>
  );
}
