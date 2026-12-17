import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { contactCard } from "./styles";

type ContactCardProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  /** Email address or phone number shown under the description. */
  detail?: React.ReactNode;
  /** The action button, pinned to the bottom of the card. */
  children: React.ReactNode;
};

/** Figma 75:1275 (260x280). Compact on mobile, icon above the title from `sm`. */
export function ContactCard({ title, description, icon: Icon, detail, children }: ContactCardProps) {
  return (
    <div
      className={cn(
        contactCard,
        "flex h-full flex-col p-5 sm:min-h-[280px] sm:pb-[22px] sm:pl-[30px] sm:pr-4 sm:pt-[31px]",
      )}
    >
      <div className="flex items-center gap-3 sm:block">
        <span className="grid size-11 shrink-0 place-items-center rounded-full border-[0.5px] border-brand/20 bg-brand/5 text-brand sm:size-[50px]">
          <Icon className="size-5 sm:size-6" strokeWidth={1.5} aria-hidden />
        </span>
        <h2 className="text-lg font-semibold leading-[18px] text-navy sm:mt-[19px]">{title}</h2>
      </div>
      <p className="mt-3 text-pretty text-base leading-[21px] text-navy/60 sm:mt-2">{description}</p>
      {detail ? <p className="mt-2 break-words text-base leading-[21px] text-brand sm:mt-3 @min-[1080px]:text-sm">{detail}</p> : null}
      <div className="mt-auto pt-4 sm:pt-2.5">{children}</div>
    </div>
  );
}
