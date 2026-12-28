import type { Metadata } from "next";
import { ContactCards } from "@/components/support/contact-cards";
import { Faq } from "@/components/support/faq";
import { StillNeedHelp } from "@/components/support/still-need-help";
import { SupportHeader } from "@/components/support/support-header";

export const metadata: Metadata = { title: "Support" };

/** Figma 75:1111. Four contact cards, then the FAQ and the help card stacked in a single centered column. */
export default function SupportPage() {
  return (
    <div className="grid grid-cols-1 gap-5">
      <SupportHeader />
      <ContactCards />
      <div className="flex flex-col gap-4">
        <Faq />
        <StillNeedHelp />
      </div>
    </div>
  );
}
