import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GiftCardQuoteForm } from "@/components/landing/gift-card-quote-form";
import { Button } from "@/components/ui/button";

const benefits = [
  "Competitive rates",
  "Fast Processing",
  "Wide Range of gift cards",
  "Secure & reliable",
];

/**
 * "Featured service" card (Figma 53:5203 dark / 53:5283 light, 1200 x 484, 48px radius).
 * Three columns from xl (copy 404, quote form 408, art 343 of the 1155px after the 45px left
 * padding). md: copy and form side by side with the art centred below. Below md everything stacks.
 */
export function FeaturedService() {
  return (
    <article
      aria-labelledby="featured-service-heading"
      className="service-card-frame mt-10 grid grid-cols-1 items-start gap-8 rounded-[48px] p-6 shadow-[10px_10px_5px_0_rgba(98,164,250,0.05)] sm:p-8 md:grid-cols-2 xl:mt-[54px] xl:min-h-[484px] xl:grid-cols-[404fr_408fr_343fr] xl:gap-0 xl:py-[38px] xl:pr-0 xl:pl-[44px]"
    >
      <div>
        <p className="text-sm leading-5 uppercase text-section-accent sm:text-xl">Featured service</p>
        <h3
          id="featured-service-heading"
          className="mt-[13px] text-[28px] leading-[1.1] font-semibold sm:text-4xl sm:leading-9 md:text-[28px] md:leading-[1.1] xl:text-4xl xl:leading-9"
        >
          Turn your gift cards
          <br className="max-xl:hidden" /> into value.
        </h3>
        <p className="mt-4 max-w-[303px] text-base leading-5">
          Have a gift card you don’t need? Trade it through Wallecta and receive value without the
          unnecessary complexity.
        </p>

        <ul className="mt-[26px] flex flex-col gap-2">
          {benefits.map((benefit) => (
            <li key={benefit} className="flex items-center gap-1">
              <Image
                src="/images/landing/how-it-works/check-circle.svg"
                alt=""
                width={24}
                height={24}
              />
              {benefit}
            </li>
          ))}
        </ul>

        <Button
          asChild
          variant="ctaOutline"
          className="mt-[10px] h-12 w-[200px] justify-between border-[length:1px] border-eyebrow pr-[14px] pl-[23px] text-eyebrow shadow-none hover:bg-eyebrow/10"
        >
          <Link href="/signup">
            Start Trading
            <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-6" />
          </Link>
        </Button>
      </div>

      <div className="xl:mt-[6px]">
        <GiftCardQuoteForm />
      </div>

      {/* Same artwork as the "Trade Gift Cards" service card (image 21 / 22, 235 x 195.6). */}
      <div aria-hidden="true" className="flex justify-center md:col-span-2 xl:col-span-1 xl:block xl:pt-[101px] xl:pl-[47px]">
        <Image
          src="/images/gift-cards/hero.png"
          alt=""
          width={1134}
          height={944}
          sizes="235px"
          className="h-auto w-[235px] max-w-none drop-shadow-[5px_10px_5px_rgba(0,0,0,0.05)]"
        />
      </div>
    </article>
  );
}
