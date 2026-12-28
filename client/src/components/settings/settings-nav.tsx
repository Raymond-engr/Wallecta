import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { settingsSections, type SettingsSectionId } from "./data";
import { panel } from "./styles";

/** Vertical list-and-detail trigger list shown at `/settings`. */
export function SettingsNav({
  active,
  hasExplicitSection,
}: {
  active: SettingsSectionId;
  hasExplicitSection: boolean;
}) {
  return (
    <nav
      aria-label="Settings sections"
      className={cn(
        panel,
        "min-w-0 p-3 sm:p-4",
        hasExplicitSection ? "hidden" : "block",
      )}
    >
      <ul className="grid grid-cols-1 gap-1.5 sm:gap-2">
        {settingsSections.map(({ id, title, description, icon: Icon, tone, href }) => {
          const current = !href && id === active;
          const isDanger = tone === "danger";
          return (
            <li key={id}>
              <Link
                href={href ?? `/settings?section=${id}`}
                scroll={href ? undefined : false}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex min-h-[64px] items-center justify-between gap-3 rounded-xl border-[0.5px] px-3 py-2.5 transition-colors",
                  current
                    ? isDanger
                      ? "border-danger/30 bg-danger/5 text-danger-strong"
                      : "border-brand/25 bg-brand/5 text-brand"
                    : isDanger
                      ? "border-transparent text-danger-strong hover:bg-danger/5"
                      : "border-transparent text-navy hover:bg-brand/5",
                )}
              >
                <span className="flex min-w-0 items-center gap-3.5">
                  <span
                    className={cn(
                      "grid size-10 shrink-0 place-items-center rounded-full border-[0.5px]",
                      isDanger
                        ? current
                          ? "border-danger/30 bg-danger/15 text-danger-strong"
                          : "border-danger/20 bg-danger/10 text-danger-strong"
                        : current
                          ? "border-brand/25 bg-brand/20 text-brand"
                          : "border-brand/20 bg-brand/10 text-brand",
                    )}
                  >
                    <Icon className="size-5" strokeWidth={1.6} aria-hidden />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-semibold leading-tight">{title}</span>
                    <span
                      className={cn(
                        "mt-0.5 block truncate text-xs leading-tight",
                        current
                          ? isDanger
                            ? "text-danger-strong"
                            : "text-brand"
                          : isDanger
                            ? "text-danger-strong/80"
                            : "text-navy/65",
                      )}
                    >
                      {description}
                    </span>
                  </span>
                </span>

                <ChevronRight
                  className={cn(
                    "size-4 shrink-0",
                    isDanger ? "text-danger-strong/70" : "text-navy/45",
                  )}
                  aria-hidden
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
