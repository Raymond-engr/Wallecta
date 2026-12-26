"use client";

import { ChevronDown, RotateCcw, Search } from "lucide-react";
import { card, control } from "@/lib/styles";
import { cn } from "@/lib/utils";
import {
  categoryFilterOptions,
  hasActiveFilters,
  statusFilterOptions,
  type StatusFilter,
  type TransactionFilterState,
} from "./filters";

interface TransactionFiltersProps {
  filters: TransactionFilterState;
  onChange: (patch: Partial<TransactionFilterState>) => void;
  onReset: () => void;
}

export function TransactionFilters({ filters, onChange, onReset }: TransactionFiltersProps) {
  const active = hasActiveFilters(filters);

  return (
    <section aria-labelledby="transaction-filters-heading" className={cn(card, "p-3.5 sm:p-4")}>
      <h2 id="transaction-filters-heading" className="sr-only">
        Filter transactions
      </h2>

      <div className="flex items-center gap-2">
        <label className={cn(control, "flex min-w-0 flex-1 items-center gap-2 px-3")}>
          <Search className="size-4 shrink-0 text-navy/60" aria-hidden />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onChange({ search: e.target.value })}
            aria-label="Search transactions"
            placeholder="Search reference or title"
            className="w-full min-w-0 bg-transparent text-xs text-navy outline-none placeholder:text-navy/65"
          />
        </label>

        <div className="relative w-[124px] shrink-0 sm:w-[148px]">
          <select
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => onChange({ status: e.target.value as StatusFilter })}
            className={cn(control, "w-full appearance-none pl-3 pr-8 font-medium")}
          >
            {statusFilterOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-navy/65"
            aria-hidden
          />
        </div>

        {active && (
          <button
            type="button"
            onClick={onReset}
            aria-label="Reset filters"
            className={cn(
              control,
              "inline-flex shrink-0 items-center justify-center gap-1.5 bg-surface px-3 font-semibold hover:bg-brand/10 hover:text-brand",
            )}
          >
            <RotateCcw className="size-3.5" aria-hidden />
            <span className="hidden sm:inline">Reset</span>
          </button>
        )}
      </div>

      {/* Single-row horizontal-scroll category pills with hidden scrollbar */}
      <div
        role="group"
        aria-label="Filter by category"
        className="mt-3 flex gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {categoryFilterOptions.map(({ value, label }) => {
          const isSelected = filters.category === value;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => onChange({ category: value })}
              className={cn(
                "h-9 shrink-0 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold transition-colors",
                isSelected
                  ? "bg-brand text-white shadow-2xs"
                  : "border border-navy/10 bg-surface text-navy/80 hover:border-brand/30 hover:text-navy",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
