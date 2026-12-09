import { cn } from "@/lib/utils";

/** Figma: 1px rules either side of "or", 7px gaps, starts 4px in from the form edge. */
export function OrDivider({ className }: { className?: string }) {
  return (
    <div
      role="separator"
      aria-label="or"
      className={cn("flex h-5 items-center gap-[7px] sm:ml-1", className)}
    >
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
      <span aria-hidden="true" className="text-base leading-[normal] text-ink-muted">
        or
      </span>
      <span aria-hidden="true" className="h-px flex-1 bg-line" />
    </div>
  );
}
