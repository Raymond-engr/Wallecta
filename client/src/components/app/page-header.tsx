import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type PageHeaderProps = {
  title: string;
  description?: ReactNode;
  trailing?: ReactNode;
  className?: string;
};

export function PageHeader({ title, description, trailing, className }: PageHeaderProps) {
  return (
    <header className={cn(className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
        <h1 className="min-w-0 text-xl font-bold leading-tight tracking-[-0.02em] text-navy sm:text-2xl">
          {title}
        </h1>
        {trailing ? <div className="shrink-0">{trailing}</div> : null}
      </div>
      {typeof description === "string" ? (
        <p className="mt-1 hidden truncate text-sm leading-6 text-navy/70 sm:block">
          {description}
        </p>
      ) : description ? (
        <div className="mt-1 hidden text-sm leading-6 text-navy/70 sm:block">{description}</div>
      ) : null}
    </header>
  );
}
