import { ArrowDown, ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

/** Percentage movement with a direction arrow. Zero counts as up, as in the design. */
export function Change({ value, className }: { value: number; className?: string }) {
  const Icon = value < 0 ? ArrowDown : ArrowUp;
  return (
    <span className={cn("flex items-center gap-0.5", value < 0 ? "text-danger" : "text-success", className)}>
      <Icon className="size-[1em] shrink-0" aria-label={value < 0 ? "Down" : "Up"} />
      {Math.abs(value).toFixed(1)}%
    </span>
  );
}
