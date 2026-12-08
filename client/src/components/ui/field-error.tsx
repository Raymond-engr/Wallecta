import { cn } from "@/lib/utils";

/** Inline validation message. Pair with `aria-describedby` on the field. */
export function FieldError({
  id,
  message,
  className,
}: {
  id: string;
  message?: string;
  className?: string;
}) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className={cn("mt-1.5 text-sm leading-4 text-destructive", className)}
    >
      {message}
    </p>
  );
}
