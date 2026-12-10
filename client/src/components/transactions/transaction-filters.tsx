"use client";

import { FileText, Search } from "lucide-react";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { categories, categoryCounts } from "./data";
import { amountOptions, dateRanges, statusOptions, typeOptions, type Filters } from "./filters";
import { outlined } from "./styles";

type Props = { filters: Filters; onChange: (patch: Partial<Filters>) => void };

type SelectProps = {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
};

/** 84x48 field: small label on top, the chosen value under it. The whole box is the select. */
function SelectField({ label, value, options, onChange }: SelectProps) {
  return (
    <label className={cn(outlined, "relative block h-12 w-[84px] shrink-0")}>
      <span className="pointer-events-none absolute left-[7px] top-1.5 text-[8px] leading-[10px] text-navy/60">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="absolute inset-0 h-full w-full appearance-none rounded-lg bg-transparent pb-[7px] pl-[7px] pr-1 pt-[17px] text-[8px] text-navy"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Figma 76:2699 (664x153): search, four selects, then the "All" button and the category strip. */
export function TransactionFilters({ filters, onChange }: Props) {
  const all = filters.category === "All";
  return (
    <section aria-labelledby="transaction-filters" className={cn(card, "flex min-h-[153px] flex-col gap-[19px] px-3.5 pb-5 pt-[18px]")}>
      <h2 id="transaction-filters" className="sr-only">
        Filter transactions
      </h2>
      <div className="flex flex-wrap items-start gap-2">
        <label
          className={cn(
            outlined,
            "flex h-9 w-full items-center gap-[9px] px-1.5 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-brand sm:w-[260px]",
          )}
        >
          <Search className="size-3 shrink-0 text-navy" aria-hidden />
          <input
            type="search"
            value={filters.query}
            onChange={(e) => onChange({ query: e.target.value })}
            aria-label="Search transactions"
            placeholder="Search by transaction ID, type or reference"
            className="w-full min-w-0 bg-transparent text-[10px] outline-none placeholder:text-navy/30"
          />
        </label>
        <SelectField label="Date range" value={filters.range} options={dateRanges} onChange={(range) => onChange({ range })} />
        <SelectField
          label="Type"
          value={filters.category}
          options={typeOptions}
          onChange={(category) => onChange({ category: category as Filters["category"] })}
        />
        <SelectField
          label="Status"
          value={filters.status}
          options={statusOptions}
          onChange={(status) => onChange({ status: status as Filters["status"] })}
        />
        <SelectField label="Amount" value={filters.amount} options={amountOptions} onChange={(amount) => onChange({ amount })} />
      </div>
      <div className="flex gap-2">
        <button
          type="button"
          aria-pressed={all}
          onClick={() => onChange({ category: "All" })}
          className={cn(
            "flex h-12 w-16 shrink-0 items-center gap-1.5 rounded-lg px-[7px] text-base font-semibold",
            all ? "border border-brand/20 bg-brand text-white" : cn(outlined, "text-navy hover:bg-brand/5"),
          )}
        >
          <FileText className="size-[18px] shrink-0" strokeWidth={1.5} aria-hidden />
          All
        </button>
        <ul className={cn(outlined, "flex h-12 min-w-0 flex-1 items-center overflow-x-auto")}>
          {categories.map((category, i) => {
            const active = filters.category === category;
            return (
              <li key={category} className="flex h-full shrink-0 items-center">
                {i > 0 && <span aria-hidden className="h-5 w-px bg-navy/20" />}
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChange({ category: active ? "All" : category })}
                  className="flex h-full w-[91px] items-start gap-1.5 pl-2.5 pt-[13px] text-left text-[9px] leading-[normal] text-navy"
                >
                  <span aria-hidden className={cn("size-[22px] shrink-0 rounded-full", active ? "bg-brand" : "bg-brand/10")} />
                  <span className={cn("flex flex-col", active && "font-semibold")}>
                    {category}
                    <span>{categoryCounts[category]}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
