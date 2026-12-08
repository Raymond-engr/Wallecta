import * as React from "react";
import { cn } from "@/lib/utils";

// Figma: 56px tall, 12px radius, 24px left padding, 20% black border/placeholder.
function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-14 w-full min-w-0 rounded-control border border-line bg-background px-6 text-base leading-4 text-foreground transition-colors",
        "placeholder:text-ink-faint",
        "focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
        "disabled:cursor-not-allowed disabled:opacity-60",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/30",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
