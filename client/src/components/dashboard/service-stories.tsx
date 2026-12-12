import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Compact irregular 4-card bento showcasing key Wallecta solutions with custom SVG clipart.
 * Renders as a 7/5 + 5/7 grid on both mobile and desktop.
 */
export function ServiceStories() {
  return (
    <section aria-label="Explore Wallecta Services" className="grid grid-cols-12 gap-2.5">
      {/* 1. Flights (7 cols, deep gradient) */}
      <Link
        href="/flights"
        className={cn(
          "group relative col-span-7 flex min-h-[104px] flex-col justify-between overflow-hidden rounded-2xl p-3 text-white transition-transform active:scale-[0.99]",
          "bg-gradient-to-br from-navy via-brand-hover to-brand shadow-[0_8px_20px_rgba(6,6,74,0.14)]",
        )}
      >
        <div className="flex items-start justify-between gap-1.5">
          <h3 className="text-sm font-bold tracking-tight sm:text-base">Flights</h3>
          <ArrowUpRight className="size-3.5 shrink-0 text-white/80 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
        </div>

        <div className="mt-1.5 flex items-end justify-between gap-2">
          <p className="text-xs leading-snug text-white/90">
            Chase horizons, board in seconds.
          </p>
          <svg viewBox="0 0 64 32" className="h-7 w-14 shrink-0 text-white/90" fill="none" aria-hidden>
            <path
              d="M4 26 C 18 26, 28 11, 48 10"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeDasharray="3 3"
              strokeOpacity="0.6"
              strokeLinecap="round"
            />
            <circle cx="6" cy="26" r="2.2" fill="currentColor" fillOpacity="0.7" />
            <path d="M43 9 L60 5 L52 15 L49 11.5 L44 13 Z" fill="currentColor" fillOpacity="0.95" />
          </svg>
        </div>
      </Link>

      {/* 2. Travel eSIM (5 cols, tinted surface) */}
      <Link
        href="/esim"
        className="group relative col-span-5 flex min-h-[104px] flex-col justify-between overflow-hidden rounded-2xl border border-brand/15 bg-surface p-3 text-navy transition-colors hover:border-brand/35 active:scale-[0.99]"
      >
        <div className="flex items-start justify-between gap-1">
          <h3 className="text-sm font-bold tracking-tight sm:text-base">eSIM</h3>
          <ArrowUpRight className="size-3.5 shrink-0 text-brand transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
        </div>

        <div className="mt-1.5 flex items-end justify-between gap-1.5">
          <p className="text-xs leading-snug text-navy/80">
            Land already connected.
          </p>
          <svg viewBox="0 0 48 28" className="h-6 w-10 shrink-0" fill="none" aria-hidden>
            <rect x="20" y="4" width="24" height="20" rx="4" className="fill-brand/15 stroke-brand" strokeWidth="1.5" />
            <rect x="25" y="10" width="7" height="7" rx="1" className="fill-brand/30 stroke-brand" strokeWidth="1.2" />
            <path d="M5 20 A10 10 0 0 1 15 10" className="stroke-brand" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.5" />
            <path d="M9 20 A6 6 0 0 1 15 14" className="stroke-brand" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.85" />
            <circle cx="15" cy="20" r="1.8" className="fill-brand" />
          </svg>
        </div>
      </Link>

      {/* 3. Virtual Cards (5 cols, crisp canvas card) */}
      <Link
        href="/cards"
        className="group relative col-span-5 flex min-h-[104px] flex-col justify-between overflow-hidden rounded-2xl border border-navy/10 bg-canvas p-3 text-navy transition-colors hover:border-brand/35 active:scale-[0.99]"
      >
        <div className="flex items-start justify-between gap-1">
          <h3 className="text-sm font-bold tracking-tight sm:text-base">Cards</h3>
          <ArrowUpRight className="size-3.5 shrink-0 text-brand transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
        </div>

        <div className="mt-1.5 flex items-end justify-between gap-1.5">
          <p className="text-xs leading-snug text-navy/80">
            Spend across borders.
          </p>
          <svg viewBox="0 0 52 28" className="h-6 w-11 shrink-0" fill="none" aria-hidden>
            <rect x="4" y="6" width="38" height="19" rx="4" className="fill-navy/10" transform="rotate(-6 4 6)" />
            <rect x="10" y="4" width="38" height="20" rx="4" className="fill-brand" />
            <rect x="15" y="9" width="7" height="5" rx="1" className="fill-lavender" />
            <circle cx="40" cy="18" r="2.2" fill="#fff" fillOpacity="0.85" />
            <circle cx="37" cy="18" r="2.2" className="fill-lavender" fillOpacity="0.85" />
          </svg>
        </div>
      </Link>

      {/* 4. Gift Cards (7 cols, soft lavender-tinted gradient) */}
      <Link
        href="/gift-cards"
        className={cn(
          "group relative col-span-7 flex min-h-[104px] flex-col justify-between overflow-hidden rounded-2xl border border-brand/20 p-3 text-navy transition-colors hover:border-brand/40 active:scale-[0.99]",
          "bg-gradient-to-br from-surface via-surface to-lavender/35",
        )}
      >
        <div className="flex items-start justify-between gap-1.5">
          <h3 className="text-sm font-bold tracking-tight sm:text-base">Gift Cards</h3>
          <ArrowUpRight className="size-3.5 shrink-0 text-brand transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
        </div>

        <div className="mt-1.5 flex items-end justify-between gap-2">
          <p className="text-xs leading-snug text-navy/80">
            Turn idle cards into instant cash.
          </p>
          <svg viewBox="0 0 56 30" className="h-7 w-12 shrink-0" fill="none" aria-hidden>
            <rect x="10" y="7" width="38" height="21" rx="5" className="fill-brand/15 stroke-brand" strokeWidth="1.5" />
            <path d="M29 7 V28 M10 17 H48" className="stroke-brand" strokeWidth="1.4" />
            <path
              d="M29 7 C29 3 23 3 23 6 C23 7 29 7 29 7 Z M29 7 C29 3 35 3 35 6 C35 7 29 7 29 7 Z"
              className="fill-brand/25 stroke-brand"
              strokeWidth="1.3"
            />
          </svg>
        </div>
      </Link>
    </section>
  );
}
