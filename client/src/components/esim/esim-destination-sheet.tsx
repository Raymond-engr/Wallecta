"use client";

import { useEffect, useState } from "react";
import { Check, Search } from "lucide-react";
import { Sheet } from "@/components/app/sheet";
import {
  esimCatalog,
  groupEsimDestinations,
  searchEsimDestinations,
  formatEsimPrice,
} from "@/lib/esim-catalog";
import { cn } from "@/lib/utils";
import type { EsimDestination } from "@/types/api/esim";

type Props = {
  open: boolean;
  onClose: () => void;
  selectedId: string;
  onSelect: (destination: EsimDestination) => void;
};

export function EsimDestinationSheet({ open, onClose, selectedId, onSelect }: Props) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => setQuery(""), 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  const results = searchEsimDestinations(esimCatalog, query);
  const groups = groupEsimDestinations(results);

  return (
    <Sheet open={open} onClose={onClose} title="All destinations" className="sm:max-w-[560px]">
      <div>
        <label htmlFor="esim-destination-search" className="sr-only">
          Search destinations
        </label>
        <div className="flex items-center gap-2 rounded-control border border-navy/20 bg-white px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
          <Search className="size-4 shrink-0 text-navy/60" aria-hidden="true" />
          <input
            id="esim-destination-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search country or region"
            autoComplete="off"
            className="h-11 min-w-0 flex-1 bg-transparent text-base text-navy outline-none placeholder:text-navy/50 sm:text-sm"
          />
        </div>
        <p className="mt-2 text-xs leading-5 text-navy/70" role="status" aria-live="polite">
          {results.length} {results.length === 1 ? "destination" : "destinations"}
          {query.trim() ? ` matching “${query.trim()}”` : ""}
        </p>

        {groups.length === 0 ? (
          <div className="mt-4 rounded-xl border border-navy/10 bg-surface p-4 text-sm text-navy/75">
            <p>No destinations match that search.</p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-brand underline underline-offset-2"
            >
              Clear search
            </button>
          </div>
        ) : (
          <div className="mt-2 flex flex-col gap-4">
            {groups.map((group) => (
              <section key={group.region} aria-labelledby={`esim-region-${group.region.replace(/\s+/g, "-").toLowerCase()}`}>
                <h3
                  id={`esim-region-${group.region.replace(/\s+/g, "-").toLowerCase()}`}
                  className="text-xs font-bold uppercase tracking-wide text-navy/70"
                >
                  {group.region}
                </h3>
                <ul className="mt-1.5 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {group.destinations.map((destination) => {
                    const active = destination.id === selectedId;
                    const fromPrice = destination.plans[0]?.priceNgn ?? "0";
                    return (
                      <li key={destination.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelect(destination);
                            onClose();
                          }}
                          aria-pressed={active}
                          className={cn(
                            "flex min-h-12 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                            active
                              ? "border-brand bg-brand/[0.06]"
                              : "border-navy/15 bg-white hover:border-brand/35",
                          )}
                        >
                          <span
                            className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand/10 font-amount text-xs font-bold text-brand"
                            aria-hidden="true"
                          >
                            {destination.code}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block break-words text-sm font-semibold leading-snug text-navy">
                              {destination.name}
                            </span>
                            <span className="block text-xs text-navy/70">
                              From {formatEsimPrice(fromPrice)}
                            </span>
                          </span>
                          {active && <Check className="size-4 shrink-0 text-brand" aria-hidden="true" />}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </Sheet>
  );
}
