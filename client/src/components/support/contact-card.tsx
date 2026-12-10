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

/** Figma 75:1275 (260x280). Icon circle, title, text, optional detail line, then a 48px action. */
export function ContactCard({ title, description, icon: Icon, detail, children }: ContactCardProps) {
  return (
    <div className={cn(contactCard, "flex h-full min-h-[280px] flex-col pb-[22px] pl-[30px] pr-4 pt-[31px]")}>
      <span className="grid size-[50px] shrink-0 place-items-center rounded-full border-[0.5px] border-brand/20 bg-brand/5 text-brand">
        <Icon className="size-6" strokeWidth={1.5} aria-hidden />
      </span>
      <h2 className="mt-[19px] text-lg font-semibold leading-[18px] text-navy">{title}</h2>
      <p className="mt-2 text-base leading-5 text-navy/60">{description}</p>
      {detail ? <p className="mt-3 break-words text-base leading-5 text-brand">{detail}</p> : null}
      <div className="mt-auto pt-2.5">{children}</div>
    </div>
  );
}
