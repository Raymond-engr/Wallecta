"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { faqs } from "./data";
import { faqPanel } from "./styles";

/** Figma 75:1335 (691x439). Rows are 56px with a 5% brand divider. One answer is open at a time. */
export function Faq() {
  const baseId = useId();
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section id="faq" aria-labelledby="faq-title" className={cn(faqPanel, "min-h-[439px] scroll-mt-24 px-4 pb-9 pt-[25.5px] sm:px-[32.5px]")}>
      <h2 id="faq-title" className="text-lg font-semibold leading-[18px] text-navy">Frequently Asked Questions</h2>
      <ul className="mt-5 border-b border-brand/5">
        {faqs.map(({ question, answer }, index) => {
          const expanded = open === index;
          const buttonId = `${baseId}-q${index}`;
          const panelId = `${baseId}-a${index}`;
          return (
            <li key={question} className="border-t border-brand/5">
              <h3>
                <button
                  type="button"
                  id={buttonId}
                  aria-expanded={expanded}
                  aria-controls={panelId}
                  onClick={() => setOpen(expanded ? null : index)}
                  className="flex w-full items-start justify-between gap-4 pb-[21px] pt-3.5 text-left text-base leading-[21px] text-navy transition-colors hover:text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40"
                >
                  {question}
                  <ChevronDown aria-hidden className={cn("size-5 shrink-0 transition-transform", expanded && "rotate-180")} />
                </button>
              </h3>
              <div id={panelId} role="region" aria-labelledby={buttonId} hidden={!expanded} className="pb-5 pr-9 text-base leading-[21px] text-navy/60">
                {answer}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
