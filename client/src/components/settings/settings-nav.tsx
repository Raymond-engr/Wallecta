import Link from "next/link";
import { cn } from "@/lib/utils";
import { settingsSections } from "./data";
import { panel } from "./styles";

/**
 * Figma 40:996 (420x652). Rows are 68px tall, 88px apart. Selection lives in the URL (`?section=`),
 * so the sections are links. Below xl the rows scroll sideways instead of stacking.
 */
export function SettingsNav({ active }: { active: string }) {
  return (
    <nav aria-label="Settings sections" className={cn(panel, "min-w-0 py-4 pl-4 pr-4 xl:min-h-[652px] xl:pb-[29.5px] xl:pl-[25.5px] xl:pr-[22.5px] xl:pt-[26.5px]")}>
      <ul className="flex gap-3 overflow-x-auto xl:grid xl:grid-cols-1 xl:gap-5 xl:overflow-visible">
        {settingsSections.map(({ id, title, description, icon: Icon }) => {
          const current = id === active;
          return (
            <li key={id} className="w-[260px] shrink-0 xl:w-auto">
              <Link
                href={id === "account" ? "/settings" : `/settings?section=${id}`}
                scroll={false}
                aria-current={current ? "true" : undefined}
                className={cn(
                  "flex h-[68px] items-center gap-4 rounded-lg border-[0.5px] px-3 transition-colors",
                  current ? "border-brand/20 bg-brand/5 text-brand" : "border-transparent text-navy hover:bg-brand/5",
                )}
              >
                <span className={cn("grid size-10 shrink-0 place-items-center rounded-full border-[0.5px] border-brand/20 text-brand", current ? "bg-brand/20" : "bg-brand/10")}>
                  <Icon className="size-6" strokeWidth={1.5} aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold leading-[18px]">{title}</span>
                  <span className="block text-[10px] leading-[normal]">{description}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
