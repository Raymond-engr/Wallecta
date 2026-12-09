import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * "Ready to move your digital value" banner (Figma 64:98 dark / 65:283 light, a 1404 / 1410 x 260
 * brand panel on the 1440 page, radius 12 in dark and 24 in light). Same content in both themes.
 * From lg it is laid out like the frame: copy at x=120, button at 41.67% + 20, phone at 58.33% - 8
 * (percentages of the panel width, top-aligned and clipped by the panel). Below lg the copy stacks
 * and a cropped phone sits underneath. The art is the same "Wallecta phone 1" as the login page.
 */
export function CtaBanner() {
  return (
    <section aria-labelledby="cta-heading" className="bg-section">
      <div className="mx-auto max-w-[1440px] px-4 pt-0 sm:px-6 lg:px-[15px] dark:lg:px-[18px]">
        <div className="relative isolate overflow-clip rounded-3xl bg-brand text-white dark:rounded-xl lg:h-[260px]">
          <div className="flex flex-col items-start gap-6 p-6 pb-0 sm:p-10 sm:pb-0 lg:contents">
            <div className="lg:absolute lg:top-[44px] lg:left-[8.55%]">
              <h2
                id="cta-heading"
                className="text-[28px] leading-[1.1] font-semibold sm:text-4xl lg:leading-9"
              >
                Ready to move your
                <br className="max-sm:hidden" /> digital value
              </h2>
            </div>
            <p className="text-base leading-5 lg:absolute lg:top-[133px] lg:left-[8.55%]">
              Join Wallecta today and experience a faster
              <br className="max-lg:hidden" /> way to trade, recharge and transact.
            </p>
            <Button
              asChild
              variant="ctaOutline"
              className="h-14 w-[220px] justify-between border-[length:1px] border-white bg-brand pr-[27px] pl-[49px] text-white shadow-none hover:bg-white/10 lg:absolute lg:top-[105px] lg:left-[calc(41.67%+20px)]"
            >
              <Link href="/signup">
                Get Started
                <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-6" />
              </Link>
            </Button>

            {/* Phone: cropped and centred below lg; from lg it is positioned against the panel. */}
            <div aria-hidden="true" className="relative mt-2 h-[210px] w-full overflow-hidden lg:contents">
              <Image
                src="/images/auth/phone.png"
                alt=""
                width={760}
                height={570}
                sizes="760px"
                className="absolute top-[-56px] left-1/2 h-auto w-[760px] max-w-none -translate-x-1/2 lg:top-0 lg:left-[calc(58.33%-8px)] lg:w-[54.13%] lg:translate-x-0"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
