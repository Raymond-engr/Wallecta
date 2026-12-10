import { ArrowUp, Check } from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { iconBadge, innerCard, panel } from "./styles";

type Stat = {
  label: string;
  value: string;
  /** This week's gain. `bold` marks an amount, which the design sets semibold. */
  week: { text: string; bold?: boolean };
  /** Tint of the round badge behind the icon. */
  tint: string;
  icon: ReactNode;
};

// Sample values from the design; replace with API data.
const stats: Stat[] = [
  {
    label: "Total Referrals",
    value: "12",
    week: { text: "3" },
    tint: "bg-brand/5",
    icon: <Image src="/images/referrals/user-group.svg" alt="" width={48} height={48} />,
  },
  {
    label: "Successful Signups",
    value: "8",
    week: { text: "2" },
    tint: "bg-brand/5",
    icon: <Check className="size-12 text-brand" strokeWidth={1.25} aria-hidden />,
  },
  {
    label: "Total Earned",
    value: "₦8,500",
    week: { text: "₦2,000", bold: true },
    tint: "bg-success/10",
    icon: <Image src="/images/referrals/money-bag.svg" alt="" width={48} height={48} />,
  },
];

/**
 * Figma 76:1805 (1109x218). Cards stack below 840px of panel width, sit in three compact columns up to
 * 1040px, and use the design's sizes from there (the 36px value needs about 330px per card).
 */
export function ReferralStats() {
  return (
    <section aria-labelledby="referral-stats" className={cn(panel, "@container p-5")}>
      <h2 id="referral-stats" className="sr-only">
        Your referral stats
      </h2>
      <ul className="grid grid-cols-1 gap-4 @min-[840px]:grid-cols-3 @min-[1040px]:gap-6">
        {stats.map(({ label, value, week, tint, icon }) => (
          <li
            key={label}
            className={cn(
              innerCard,
              "flex min-h-[175px] items-start gap-4 px-6 pt-9 @min-[1040px]:gap-[19px] @min-[1040px]:px-[34px]",
            )}
          >
            <span aria-hidden className={cn(iconBadge, tint, "size-16 @min-[1040px]:size-[76px]")}>
              {icon}
            </span>
            <dl className="flex min-w-0 flex-col gap-[19px]">
              <dt className="text-xs font-semibold leading-[18px] text-navy/60">{label}</dt>
              <dd className="whitespace-nowrap text-3xl font-semibold leading-9 text-navy @min-[1040px]:text-4xl">
                {value}
              </dd>
              <dd className="flex items-center gap-1.5 whitespace-nowrap text-xs leading-[18px] text-success">
                <ArrowUp className="size-3 shrink-0" aria-hidden />
                <span>
                  <span className={cn(week.bold && "font-semibold")}>{week.text}</span> this week
                </span>
              </dd>
            </dl>
          </li>
        ))}
      </ul>
    </section>
  );
}
