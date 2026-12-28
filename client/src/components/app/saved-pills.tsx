"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type SavedPillItem = {
  id: string;
  label: string;
  sublabel?: string;
  icon?: ReactNode;
  selected?: boolean;
  ariaLabel?: string;
  onClick: () => void;
};

type SavedPillsProps = {
  title: string;
  items: SavedPillItem[];
  className?: string;
  tabular?: boolean;
};

/**
 * Compact horizontal pill strip for saved/recent recipients, meters, smartcards,
 * and accounts across service purchase routes.
 */
export function SavedPills({ title, items, className, tabular = false }: SavedPillsProps) {
  if (items.length === 0) return null;

  return (
    <div className={className}>
      <p className="mb-2 text-xs font-semibold text-navy">{title}</p>
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            aria-pressed={item.selected}
            aria-label={item.ariaLabel}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold text-navy transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
              item.selected
                ? "border-brand/40 bg-brand/10"
                : "border-brand/15 bg-surface hover:bg-brand/10",
            )}
          >
            {item.icon}
            <span className={cn(tabular && "font-amount tabular-nums")}>{item.label}</span>
            {item.sublabel && (
              <span className="font-medium text-navy/60">{item.sublabel}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
