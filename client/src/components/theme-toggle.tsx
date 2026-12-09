"use client";

import { Moon, SunMedium } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

/**
 * Light/dark toggle (Figma 18:900). 45x22.5 track (feature colour), 23px brand thumb,
 * 12px sun on the left and moon on the right. Appearance is pure CSS via the
 * `dark:` variant, so it is correct on first paint.
 * Sun/moon are lucide icons (Figma uses sun-medium / moon-02 exports).
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      aria-pressed={isDark}
      aria-label="Dark mode"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={cn(
        "relative h-[22.5px] w-[45px] shrink-0 rounded-full bg-feature",
        // enlarge the tap target without changing the visual size
        "before:absolute before:-inset-2 before:content-['']",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="absolute top-0 left-0 size-[23px] rounded-full bg-brand transition-transform duration-200 motion-reduce:transition-none dark:translate-x-[22px]"
      />
      <SunMedium
        aria-hidden="true"
        className="absolute top-[5px] left-1.5 size-3 text-white dark:text-brand"
      />
      <Moon
        aria-hidden="true"
        className="absolute top-[5px] left-[28px] size-3 text-brand dark:text-white"
      />
    </button>
  );
}
