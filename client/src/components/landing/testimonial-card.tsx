import Image from "next/image";
import { Lines } from "@/components/landing/lines";

export type Testimonial = {
  name: string;
  /** Path under public/. */
  avatar: string;
  /** Stars filled, out of 5. */
  rating: number;
  /** The quote, split where Figma breaks the lines (see Lines). */
  quote: readonly string[];
};

/**
 * One testimonial (Figma 54:5367 / 54:5379 / 54:5391 dark, 54:5454 / 54:5466 / 54:5478 light,
 * 385 x 260). Light: white, 48px radius, soft blue shadow. Dark: brand @ 10% over the page, 1px
 * brand border, 24px radius. The border is transparent in light so the text sits at the same x
 * in both themes (avatar at x=37, copy at x=117, as in Figma).
 */
export function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  const { name, avatar, rating, quote } = testimonial;

  return (
    <article className="flex h-full min-h-[260px] flex-col rounded-[48px] border border-transparent bg-white px-9 pt-[38px] pb-8 shadow-[10px_10px_5px_0_rgba(98,164,250,0.05)] dark:rounded-[24px] dark:border-brand dark:bg-nav-surface">
      <header className="flex items-end gap-4">
        <Image
          src={avatar}
          alt=""
          width={64}
          height={64}
          className="size-16 shrink-0 rounded-full object-cover"
        />
        <div className="flex min-w-0 translate-y-px flex-col gap-1.5">
          <h4 className="text-[22px] leading-[22px] font-semibold">{name}</h4>
          <div role="img" aria-label={`Rated ${rating} out of 5`} className="flex gap-2">
            {Array.from({ length: rating }, (_, index) => (
              <Image
                key={index}
                src="/images/landing/testimonials/star.png"
                alt=""
                width={24}
                height={24}
                className="size-6"
              />
            ))}
          </div>
        </div>
      </header>

      <blockquote className="mt-4 pl-20 text-base leading-5">
        <p>
          <Lines lines={quote} />
        </p>
        <footer className="mt-5 flex items-center gap-1.5">
          <span aria-hidden="true" className="h-px w-3 bg-current" />
          verified user.
        </footer>
      </blockquote>
    </article>
  );
}
