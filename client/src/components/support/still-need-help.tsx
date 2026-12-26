import { ArrowRight, SquareArrowOutUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { supportEmail } from "./data";
import { helpPanel } from "./styles";

/** Figma 75:1324 (393x440). Centered stack: 120px circle, title, text, 220px button. */
export function StillNeedHelp() {
  return (
    <section aria-labelledby="still-need-help" className={cn(helpPanel, "flex flex-col items-center px-6 pb-12 pt-10 text-center sm:min-h-[440px] sm:pb-16 sm:pt-[63.5px]")}>
      <span className="grid size-24 place-items-center rounded-full border-[0.5px] border-brand/20 bg-surface text-brand sm:size-[120px]">
        <SquareArrowOutUpRight className="size-8 sm:size-10" strokeWidth={2} aria-hidden />
      </span>
      <h2 id="still-need-help" className="mt-[18px] text-lg font-semibold leading-[18px] text-navy">Still need Help?</h2>
      <p className="mt-2 max-w-[300px] text-pretty text-base leading-[21px] text-navy/60">
        Our support team is ready to assist you with any other questions
      </p>
      <Button asChild size="compact" className="mt-8 w-full gap-1 sm:mt-[46px] sm:w-55">
        <a href={`mailto:${supportEmail}`}>
          Contact Support <ArrowRight className="size-[18px]" aria-hidden />
        </a>
      </Button>
    </section>
  );
}
