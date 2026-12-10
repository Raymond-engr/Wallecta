import { InfinityIcon, UserRound, UserRoundPlus, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { iconBadge, innerCard, panel } from "./styles";

type Reward = {
  title: string;
  text: string;
  /** Width of the description in the design, so the lines break where Figma's do. */
  measure: string;
  icon: LucideIcon;
};

const rewards: Reward[] = [
  { title: "For You", text: "Get up to 100% Commission per successful referral.", measure: "max-w-[179px]", icon: UserRound },
  { title: "For Your friend", text: "Get a special welcome bonus on signup", measure: "max-w-[165px]", icon: UserRoundPlus },
  { title: "No Limit", text: "Refer as many people as you want and keep earning.", measure: "max-w-[165px]", icon: InfinityIcon },
];

/**
 * Figma 76:1874 (1109x232). Cards stack below 880px of panel width, share the row up to 1040px, and are the
 * design's fixed 298px, left-aligned (45.5px left, 133.5px right in Figma), from there.
 */
export function Rewards() {
  return (
    <section aria-labelledby="referral-rewards" className={cn(panel, "@container p-5")}>
      <h2 id="referral-rewards" className="sr-only">
        Referral rewards
      </h2>
      <ul className="grid grid-cols-1 gap-4 @min-[880px]:grid-cols-3 @min-[1040px]:grid-cols-[repeat(3,298px)] @min-[1040px]:gap-[18px] @min-[1040px]:px-[25px] @min-[1040px]:pb-[9px] @min-[1040px]:pt-[7px]">
        {rewards.map(({ title, text, measure, icon: Icon }) => (
          <li key={title} className={cn(innerCard, "flex min-h-[175px] items-start gap-3.5 p-[17px]")}>
            <span aria-hidden className={cn(iconBadge, "size-16 bg-brand/5")}>
              <Icon className="size-12 text-brand" strokeWidth={1.25} />
            </span>
            <div className="mt-[21px] min-w-0">
              <h3 className="text-[22px] font-semibold leading-[22px] text-navy">{title}</h3>
              <p className={cn("mt-2 text-xs leading-[18px] text-navy/80", measure)}>{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
