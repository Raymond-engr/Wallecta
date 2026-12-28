import Image from "next/image";
import { AlertCircle, RotateCw } from "lucide-react";
import { cn } from "@/lib/utils";

type ErrorFallbackProps = {
  title?: string;
  message?: string;
  onRetry?: () => void;
  compact?: boolean;
  className?: string;
};

export function ErrorFallback({
  title = "Couldn’t load this section",
  message = "Check your connection and try again.",
  onRetry,
  compact = false,
  className,
}: ErrorFallbackProps) {
  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-danger/20 bg-danger/5 text-center",
        compact ? "px-3 py-3.5" : "px-4 py-6",
        className,
      )}
    >
      <div className="flex items-center gap-1.5 text-danger-strong">
        <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
        <p className="text-xs font-bold text-navy sm:text-sm">{title}</p>
      </div>
      {message && <p className="mt-1 text-xs text-navy/70">{message}</p>}
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <RotateCw className="size-3.5" aria-hidden="true" />
          Try again
        </button>
      )}
    </div>
  );
}

type EmptyStateProps = {
  imageSrc?: string;
  imageAlt?: string;
  title: string;
  description: string;
  compact?: boolean;
  className?: string;
};

export function EmptyState({
  imageSrc,
  imageAlt = "",
  title,
  description,
  compact = false,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-navy/10 bg-surface text-center",
        compact ? "px-3 py-5" : "px-4 py-7",
        className,
      )}
    >
      {imageSrc && (
        <div className={cn("relative mb-2", compact ? "size-20" : "size-28")}>
          <Image
            src={imageSrc}
            alt={imageAlt}
            fill
            sizes={compact ? "80px" : "112px"}
            className="object-contain"
          />
        </div>
      )}
      <p className="text-xs font-bold text-navy sm:text-sm">{title}</p>
      <p className="mt-1 max-w-xs text-xs leading-relaxed text-navy/70">{description}</p>
    </div>
  );
}
