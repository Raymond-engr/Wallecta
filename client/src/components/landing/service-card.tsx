import Link from "next/link";
import { ArrowRight } from "lucide-react";

type ServiceCardProps = {
  title: string;
  description: string;
  /** Link label and destination for the whole card. */
  cta: string;
  href: string;
  /** Artwork for the top of the card (use cqw units; the card is the container). */
  art: React.ReactNode;
};

/**
 * One service card (Figma 50:5109 / 50:5122 / 50:5115 dark, 50:5139 / 50:5152 / 50:5145 light;
 * mobile 65:405 / 65:411 / 65:417, 372 x 495, 24px radius, 20px Bold title). 387 x 520, 56px
 * radius from lg. Light: white with a soft blue shadow. Dark: brand @ 10% over the
 * page colour with a 1px brand border. The card is its own @container, so the artwork and
 * side padding are in cqw and shrink with the column. The whole card is clickable through
 * the CTA link (stretched with ::after).
 */
export function ServiceCard({ title, description, cta, href, art }: ServiceCardProps) {
  return (
    <article className="group @container relative isolate flex min-h-[495px] w-full max-w-[387px] flex-col overflow-clip rounded-3xl lg:min-h-[520px] lg:rounded-[56px] border border-transparent bg-white shadow-[10px_10px_5px_5px_rgba(98,164,250,0.05)] has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-ring dark:border-brand dark:bg-nav-surface">
      {/* Artwork zone: ends where the title starts (267px of 385px at full size). */}
      <div aria-hidden="true" className="relative h-[69.351cqw] shrink-0">
        {art}
      </div>

      <div className="px-[9.61cqw]">
        <h3 className="text-xl leading-[normal] font-bold lg:text-2xl lg:leading-7 lg:font-semibold xl:text-[28px]">{title}</h3>
        <p className="mt-3 max-w-[300px] text-base leading-5 lg:mt-4">{description}</p>
      </div>

      <Link
        href={href}
        className="mt-auto flex items-center justify-between pt-6 pr-[12.727cqw] pb-9 pl-[11.169cqw] text-base leading-[18px] font-semibold text-eyebrow after:absolute lg:text-lg after:inset-0 focus-visible:outline-none"
      >
        {cta}
        <ArrowRight
          aria-hidden="true"
          strokeWidth={1.5}
          className="size-6 transition-transform group-hover:translate-x-1"
        />
      </Link>
    </article>
  );
}
