import type { Metadata } from "next";
import { ContactCards } from "@/components/support/contact-cards";
import { Faq } from "@/components/support/faq";
import { StillNeedHelp } from "@/components/support/still-need-help";
import { SupportHeader } from "@/components/support/support-header";

export const metadata: Metadata = { title: "Support" };

/** Figma 75:1111. Four contact cards, then the FAQ (691) and the help card (393) side by side from xl. */
export default function SupportPage() {
  return (
    <div className="grid grid-cols-1 gap-5">
      <SupportHeader />
      <ContactCards />
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,691fr)_minmax(0,393fr)]">
        <Faq />
        <StillNeedHelp />
      </div>
    </div>
  );
}
