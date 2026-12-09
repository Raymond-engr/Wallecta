"use client";

import { SunMedium } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/**
 * "Light | Dark" switch in the footer (Figma 64:125 / 64:127 dark, 65:314 / 65:316 light): a 120 x 24
 * pill with a 60px brand thumb that sits behind the active label, and a sun icon 3px to its left.
 * The thumb and label colours come from the `dark:` variant, so the first paint is correct; the
 * buttons only report state to assistive tech.
 */
export function FooterThemeSwitch({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();

  const label =
    "relative z-10 h-6 w-[60px] rounded-full text-[14px] leading-[14px] font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div role="group" aria-label="Colour theme" className={cn("flex items-center gap-[3px]", className)}>
      <SunMedium aria-hidden="true" className="size-4 shrink-0" />
      <div className="relative flex h-6 w-[120px] rounded-full bg-canvas shadow-[10px_10px_5px_0_rgba(0,0,0,0.05)]">
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-[60px] rounded-full bg-brand transition-transform duration-200 motion-reduce:transition-none dark:translate-x-[60px]"
        />
        <button
          type="button"
          aria-pressed={theme === "light"}
          onClick={() => setTheme("light")}
          className={cn(label, "text-canvas dark:text-brand")}
        >
          Light
        </button>
        <button
          type="button"
          aria-pressed={theme === "dark"}
          onClick={() => setTheme("dark")}
          className={cn(label, "text-brand dark:text-white")}
        >
          Dark
        </button>
      </div>
    </div>
  );
}
