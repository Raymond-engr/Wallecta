import Image from "next/image";
import { Lines } from "@/components/landing/lines";
import { cn } from "@/lib/utils";

/** Figma 53:5170, 53:5179, 53:5188 (dark 53:5250, 53:5259, 53:5268 in the light frame). */
const steps = [
  {
    number: "01",
    icon: "user",
    title: ["Create an account"],
    description: ["Sign up and complete the", "required verification"],
    // Content starts 28px after the divider at xl (Figma x=469 vs divider x=441).
    className: "",
  },
  {
    number: "02",
    icon: "square-check",
    title: ["Choose what you need"],
    description: ["Trade a gift card, buy or sell crypto or", "purchase airtime and data."],
    className: "md:border-l md:pl-6 xl:pl-[27px]",
  },
  {
    number: "03",
    icon: "transfer",
    title: ["Complete your", "transaction"],
    description: ["Follow the transaction and", "receive your funds or services"],
    className: "md:border-l md:pl-6 xl:pl-[22px]",
  },
] as const;

/**
 * Below md (mobile frame 65:425 to 65:447) the steps are three centred columns with the icon
 * on top; the frame's own type is 5 to 8px, so this uses 12 to 14px. Three steps on a
 * horizontal timeline (Figma 53:5170 to 53:5202, 1200px wide, 170px tall).
 * From md: three columns, each after the first behind a 1px brand divider, with a dot where the
 * divider meets the baseline. From xl the icon sits beside the text and the columns follow
 * Figma's 322 / 472 / 407 split. Below md the steps simply stack.
 */
export function StepsTimeline() {
  return (
    <ol className="relative mt-8 grid grid-cols-3 gap-x-3 md:mt-[13px] md:gap-0 xl:grid-cols-[322fr_472fr_407fr]">
      {/* Baseline (Figma "Line 15": 1196px, starts 4px in) */}
      <span aria-hidden="true" className="absolute bottom-0 left-1 hidden h-px w-[calc(100%-4px)] bg-brand md:block" />

      {steps.map((step, index) => (
        <li
          key={step.number}
          className={cn(
            "relative flex flex-col items-center gap-3 border-brand text-center md:min-h-[170px] md:items-start md:gap-4 md:pt-[23px] md:pb-[19px] md:text-left xl:flex-row xl:gap-6",
            step.className,
          )}
        >
          <span
            aria-hidden="true"
            className={cn(
              "absolute bottom-0 hidden size-3 translate-y-1/2 rounded-full bg-brand md:block",
              index === 0 ? "left-px" : "-left-[7px]",
            )}
          />

          <span className="grid size-10 shrink-0 place-content-center rounded-full bg-brand drop-shadow-[10px_10px_2.5px_rgba(0,0,0,0.05)] sm:size-14 md:size-16">
            <Image
              src={`/images/landing/how-it-works/${step.icon}.svg`}
              alt=""
              width={24}
              height={24}
              className="size-4 sm:size-5 md:size-6"
            />
          </span>

          <div className="flex min-w-0 flex-col gap-2">
            <p className="text-lg leading-7 font-semibold text-eyebrow sm:text-2xl md:text-[28px]">{step.number}</p>
            <h3 className="text-sm leading-[1.2] font-semibold sm:text-lg md:text-[22px] md:leading-[22px]">
              <Lines lines={step.title} />
            </h3>
            <p className="text-xs leading-4 sm:text-sm sm:leading-5 md:text-base">
              <Lines lines={step.description} />
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
