import Link from "next/link";
import { ArrowRight, Headset, Mail, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SettingsSection } from "./data";
import { panel } from "./styles";

/** Surfaces Help & Support at `/settings?section=help`. */
export function SectionPlaceholder({ section }: { section: SettingsSection }) {
  return (
    <section aria-labelledby="settings-help" className={cn(panel, "px-4 py-6 sm:px-6")}>
      <div className="flex items-center gap-2.5">
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
          <Headset className="size-5" strokeWidth={1.6} aria-hidden />
        </span>
        <div>
          <h2 id="settings-help" className="text-base font-bold text-navy sm:text-lg">
            {section.title}
          </h2>
          <p className="text-xs text-navy/70">
            Browse FAQs, start a live chat, or reach out to Wallecta support.
          </p>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-xl border-[0.5px] border-brand/20 bg-surface p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-navy">
            <Mail className="size-4 text-brand" aria-hidden />
            Email Support
          </div>
          <p className="mt-1 text-xs text-navy/70">support@wallecta.com</p>
        </div>

        <div className="rounded-xl border-[0.5px] border-brand/20 bg-surface p-4">
          <div className="flex items-center gap-2 text-xs font-bold text-navy">
            <MessageSquare className="size-4 text-brand" aria-hidden />
            Response Window
          </div>
          <p className="mt-1 text-xs text-navy/70">Average reply under 15 minutes</p>
        </div>
      </div>

      <Link
        href="/support"
        className="mt-5 inline-flex h-11 items-center gap-2 rounded-control bg-brand px-5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
      >
        Open Help &amp; Support <ArrowRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}
