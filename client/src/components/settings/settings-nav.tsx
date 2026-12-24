import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { settingsSections, type SettingsSectionId } from "./data";
import { panel } from "./styles";

/**
 * Mobile-first vertical list-and-detail trigger list on `< xl` (shown at `/settings`),
 * and persistent vertical sidebar on `xl+`.
 */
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
        "min-w-0 p-3 sm:p-4 xl:p-5",
        hasExplicitSection ? "hidden xl:block" : "block",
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
                      ? "border-transparent text-danger-strong hover:bg-danger/5 xl:border-danger/30 xl:bg-danger/5"
                      : "border-transparent text-navy hover:bg-brand/5 xl:border-brand/25 xl:bg-brand/5 xl:text-brand"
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
                          ? "border-danger/20 bg-danger/10 text-danger-strong xl:border-danger/30 xl:bg-danger/15"
                          : "border-danger/20 bg-danger/10 text-danger-strong"
                        : current
                          ? "border-brand/20 bg-brand/10 text-brand xl:border-brand/25 xl:bg-brand/20"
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
                            ? "text-danger-strong/80 xl:text-danger-strong"
                            : "text-navy/65 xl:text-brand"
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
                    "size-4 shrink-0 xl:hidden",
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
