import Link from "next/link";
import { ArrowRight, Headset } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SettingsSection } from "./data";
import { panel } from "./styles";

/** Stands in for settings sections without dedicated panels, and surfaces Support under Help & Support. */
export function SectionPlaceholder({ section }: { section: SettingsSection }) {
  if (section.id === "help") {
    return (
      <section aria-labelledby="settings-help" className={cn(panel, "min-h-[320px] px-4 py-6 sm:px-[21.5px]")}>
        <div className="flex h-[38px] items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-full bg-brand/10 text-brand">
            <Headset className="size-5" strokeWidth={1.6} aria-hidden />
          </span>
          <h2 id="settings-help" className="text-lg font-semibold leading-[18px] text-navy">
            {section.title}
          </h2>
        </div>
        <p className="mt-3 max-w-md text-xs leading-relaxed text-navy/70">
          Browse frequently asked questions, start a live chat, or reach out to our support team for account or transaction help.
        </p>
        <Link
          href="/support"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
        >
          Open Help &amp; Support <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </section>
    );
  }

  return (
    <section aria-labelledby="settings-placeholder" className={cn(panel, "min-h-[320px] px-4 pt-[26.5px] sm:px-[21.5px]")}>
      <div className="flex h-[38px] items-center">
        <h2 id="settings-placeholder" className="text-lg font-semibold leading-[18px] text-navy">{section.title}</h2>
      </div>
      <p className="mt-[15px] text-sm text-navy/60">Coming soon.</p>
    </section>
  );
}
