import { cn } from "@/lib/utils";
import type { SettingsSection } from "./data";
import { panel } from "./styles";

/** Not in the design: stands in for the sections that have no frame yet. */
export function SectionPlaceholder({ section }: { section: SettingsSection }) {
  return (
    <section aria-labelledby="settings-placeholder" className={cn(panel, "min-h-[320px] px-4 pt-[26.5px] sm:px-[21.5px]")}>
      <div className="flex h-[38px] items-center">
        <h2 id="settings-placeholder" className="text-lg font-semibold leading-[18px] text-navy">{section.title}</h2>
      </div>
      <p className="mt-[15px] text-sm text-navy/60">Coming soon.</p>
    </section>
  );
}
