import Image from "next/image";
import { cn } from "@/lib/utils";

const features = [
  { icon: "flash", lines: ["Fast", "Transactions"] },
  { icon: "trophy", lines: ["Competitive", "Rates"] },
  { icon: "security-validation", lines: ["Bank Level", "Security"] },
  { icon: "headset", lines: ["24/7", "Support"] },
] as const;

/**
 * Figma 18:934, 18:937, 18:944, 18:949 (desktop); 65:382 to 65:398 (mobile). Desktop: four 64px
 * brand circles (24px icon) with 13px SemiBold labels, 184px apart, two columns below 1440px so
 * the row never runs into the phone. Below lg it is one row of four with the label under each
 * circle (the frame's own labels are 7px, too small to read, so the circle is 34px and the label
 * 11px).
 */
export function HeroFeatures() {
  return (
    <ul className="grid max-w-[28rem] grid-cols-2 gap-x-4 gap-y-6 max-lg:mt-6 max-lg:w-full max-lg:max-w-xl max-lg:grid-cols-4 max-lg:gap-x-1 max-lg:gap-y-0 sm:max-lg:mt-10 sm:max-lg:gap-x-4 lg:mt-[116px] lg:ml-2 min-[1440px]:max-w-none min-[1440px]:grid-cols-[repeat(4,184px)] min-[1440px]:gap-x-0">
      {features.map((feature) => (
        <li
          key={feature.icon}
          className="flex flex-col items-center gap-1.5 text-center sm:gap-2 lg:flex-row lg:gap-3 lg:text-left"
        >
          <span
            className={cn(
              "grid size-[34px] shrink-0 place-content-center rounded-full bg-brand sm:size-14 lg:size-16",
              "drop-shadow-[10px_10px_2.5px_rgba(0,0,0,0.05)]",
            )}
          >
            <Image
              src={`/images/landing/icons/${feature.icon}.svg`}
              alt=""
              width={24}
              height={24}
              className="size-[13px] sm:size-5 lg:size-6"
            />
          </span>
          <span className="text-[11px] leading-[normal] font-semibold sm:text-[13px]">
            {feature.lines[0]}
            <br />
            {feature.lines[1]}
          </span>
        </li>
      ))}
    </ul>
  );
}
