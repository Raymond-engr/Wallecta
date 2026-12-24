"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { Info, Minimize2, Wifi } from "lucide-react";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { DataPlanItem } from "@/types/api/services";
import type { Network } from "./data";
import { NetworkLogo } from "./network-logo";

type PlanInsights = {
  pricePerGb: string;
  dailyCost: string;
  capacityBars: number;
  highlights: string[];
};

function parseSizeInGb(size: string): number {
  const match = size.trim().match(/^([\d.]+)\s*(mb|gb|tb)$/i);
  if (!match) return 1;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  if (unit === "mb") return value / 1024;
  if (unit === "tb") return value * 1024;
  return value;
}

function parseValidityDays(validity: string): number {
  const match = validity.match(/(\d+)/);
  if (!match) return 30;
  const num = Number(match[1]);
  if (/week/i.test(validity)) return num * 7;
  if (/month/i.test(validity)) return num * 30;
  return Math.max(1, num);
}

function getPlanInsights(item: DataPlanItem): PlanInsights {
  const gb = parseSizeInGb(item.size);
  const days = parseValidityDays(item.validity);
  const price = Number(item.priceNgn) || 0;

  const perGb = gb > 0 ? Math.round(price / gb) : price;
  const perDay = Math.max(1, Math.round(price / days));
  const pricePerGb = formatNaira(String(perGb), { decimals: 0 });
  const dailyCost = `~${formatNaira(String(perDay), { decimals: 0 })}/day`;

  if (gb < 1) {
    return {
      pricePerGb,
      dailyCost,
      capacityBars: 1,
      highlights: ["~12 hrs web & chat", "~250 mins audio"],
    };
  }
  if (gb <= 2) {
    return {
      pricePerGb,
      dailyCost,
      capacityBars: 2,
      highlights: ["~25–45 hrs social & web", "~2 hrs HD video"],
    };
  }
  if (gb <= 5) {
    return {
      pricePerGb,
      dailyCost,
      capacityBars: 3,
      highlights: ["HD video & calls", "Multi-app daily use"],
    };
  }
  if (gb <= 10) {
    return {
      pricePerGb,
      dailyCost,
      capacityBars: 4,
      highlights: ["~15+ hrs HD streaming", "Hotspot & remote work"],
    };
  }
  return {
    pricePerGb,
    dailyCost,
    capacityBars: 5,
    highlights: ["4K streaming & downloads", "All-month hotspot"],
  };
}

type Props = {
  plans: DataPlanItem[];
  selectedPlanId: string;
  network: Network;
  onSelectPlan: (planId: string) => void;
};

export function DataPlanGrid({ plans, selectedPlanId, network, onSelectPlan }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [lockedHeight, setLockedHeight] = useState<number | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const prevRectsRef = useRef<Map<string, DOMRect>>(new Map());

  const activeExpandedId = plans.some((p) => p.id === expandedId) ? expandedId : null;
  const hasExpanded = activeExpandedId !== null;

  function captureRects() {
    const nextRects = new Map<string, DOMRect>();
    for (const [id, el] of cardRefs.current.entries()) {
      nextRects.set(id, el.getBoundingClientRect());
    }
    prevRectsRef.current = nextRects;
  }

  function expandCard(planId: string) {
    if (!hasExpanded && gridRef.current) {
      setLockedHeight(gridRef.current.getBoundingClientRect().height);
    }
    captureRects();
    setExpandedId(planId);
  }

  function collapseExpanded() {
    if (!activeExpandedId) return;
    captureRects();
    setExpandedId(null);
    setLockedHeight(null);
  }

  useLayoutEffect(() => {
    const prevRects = prevRectsRef.current;
    if (prevRects.size === 0) return;

    const prefersReducedMotion =
      typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      prevRectsRef.current.clear();
      return;
    }

    const animations: Animation[] = [];
    for (const [id, el] of cardRefs.current.entries()) {
      const prev = prevRects.get(id);
      if (!prev) continue;
      const next = el.getBoundingClientRect();
      const dx = prev.left - next.left;
      const dy = prev.top - next.top;
      const sx = next.width > 0 ? prev.width / next.width : 1;
      const sy = next.height > 0 ? prev.height / next.height : 1;

      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) {
        continue;
      }

      const anim = el.animate(
        [
          { transformOrigin: "top left", transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
          { transformOrigin: "top left", transform: "translate(0px, 0px) scale(1, 1)" },
        ],
        {
          duration: 360,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
        },
      );
      animations.push(anim);
    }

    prevRectsRef.current.clear();
    return () => {
      for (const anim of animations) anim.cancel();
    };
  }, [activeExpandedId, plans]);

  return (
    <div
      id="plan"
      ref={gridRef}
      style={hasExpanded && lockedHeight ? { height: `${lockedHeight}px` } : undefined}
      className="relative grid min-h-[176px] grid-cols-3 content-start gap-2 sm:min-h-[192px] sm:gap-2.5"
    >
      {plans.map((item) => {
        const isSelected = selectedPlanId === item.id;
        const isExpanded = activeExpandedId === item.id;
        const isHidden = hasExpanded && !isExpanded;
        const insights = isExpanded ? getPlanInsights(item) : null;

        return (
          <div
            key={item.id}
            ref={(node) => {
              if (node) cardRefs.current.set(item.id, node);
              else cardRefs.current.delete(item.id);
            }}
            role="button"
            tabIndex={isHidden ? -1 : 0}
            aria-hidden={isHidden}
            aria-pressed={isSelected}
            aria-expanded={isExpanded}
            onClick={() => {
              if (isHidden) return;
              if (isExpanded) {
                collapseExpanded();
                return;
              }
              onSelectPlan(item.id);
            }}
            onKeyDown={(e) => {
              if (isHidden) return;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                if (isExpanded) {
                  collapseExpanded();
                } else {
                  onSelectPlan(item.id);
                }
              } else if (e.key === "Escape" && isExpanded) {
                e.stopPropagation();
                collapseExpanded();
              }
            }}
            className={cn(
              "group flex cursor-pointer flex-col justify-between rounded-2xl border text-left outline-none",
              "transition-[background-color,border-color,box-shadow,opacity,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]",
              "focus-visible:ring-2 focus-visible:ring-brand/40",
              isExpanded
                ? "absolute inset-0 z-10 overflow-y-auto border-brand/45 bg-surface p-3.5 shadow-[0_12px_30px_rgba(47,47,228,0.12)] sm:p-4"
                : isHidden
                  ? "pointer-events-none scale-90 p-2.5 opacity-0 sm:p-3"
                  : "relative p-2.5 sm:p-3",
              !isExpanded &&
                (isSelected
                  ? "border-brand bg-brand/8 shadow-[0_2px_10px_rgba(47,47,228,0.1)]"
                  : "border-navy/10 bg-surface hover:border-brand/30"),
            )}
          >
            {isExpanded && insights ? (
              <div className="flex h-full flex-col justify-between animate-in fade-in-0 duration-300">
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <NetworkLogo network={network} className="size-8 ring-2 ring-brand/15" />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="font-amount text-lg font-bold leading-none text-navy">{item.size}</span>
                        {item.recent && (
                          <span className="rounded-full bg-brand/12 px-2 py-0.5 text-[10px] font-semibold text-brand">
                            Recent
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] font-medium text-navy/65">
                        {network.name} Data • Valid for {item.validity}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="font-amount text-base font-bold tabular-nums text-brand">
                      {formatNaira(item.priceNgn, { decimals: 0 })}
                    </span>
                    <span
                      aria-hidden
                      className="grid size-6 place-items-center rounded-full bg-navy/8 text-navy/65 transition-colors group-hover:bg-brand/15 group-hover:text-brand"
                    >
                      <Minimize2 className="size-3.5" />
                    </span>
                  </div>
                </div>

                {/* Breakdown Metrics */}
                <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-xl border border-navy/8 bg-canvas/80 px-2.5 py-2">
                  <div>
                    <span className="block text-[10px] font-medium text-navy/55">Rate</span>
                    <span className="mt-0.5 block font-amount text-xs font-bold text-navy">{insights.pricePerGb}/GB</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-medium text-navy/55">Daily avg</span>
                    <span className="mt-0.5 block font-amount text-xs font-bold text-navy">{insights.dailyCost}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] font-medium text-navy/55">Capacity</span>
                    <div className="mt-1.5 flex items-center gap-1" aria-label={`Capacity ${insights.capacityBars} of 5`}>
                      {[1, 2, 3, 4, 5].map((bar) => (
                        <span
                          key={bar}
                          className={cn(
                            "h-1.5 flex-1 rounded-full transition-colors",
                            bar <= insights.capacityBars ? "bg-brand" : "bg-navy/12",
                          )}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Usage Highlights */}
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  {insights.highlights.map((note) => (
                    <span
                      key={note}
                      className="inline-flex items-center gap-1 rounded-lg bg-canvas px-2 py-1 text-[11px] font-medium text-navy/75 ring-1 ring-navy/8"
                    >
                      <Wifi className="size-3 text-brand" aria-hidden />
                      {note}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-1">
                  <span className="truncate font-amount text-sm font-bold text-navy sm:text-base">{item.size}</span>
                  <button
                    type="button"
                    aria-label={`View details for ${item.size} plan`}
                    aria-expanded={false}
                    onClick={(e) => {
                      e.stopPropagation();
                      expandCard(item.id);
                    }}
                    className="-mr-1 -mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-navy/45 transition-colors hover:bg-brand/12 hover:text-brand focus-visible:ring-2 focus-visible:ring-brand/40"
                  >
                    <Info className="size-3.5" aria-hidden />
                  </button>
                </div>

                <div className="mt-1 flex items-center gap-1">
                  <span className="truncate text-[11px] text-navy/65 sm:text-xs">{item.validity}</span>
                  {item.recent && (
                    <span
                      title="Recent"
                      className="inline-block size-1.5 shrink-0 rounded-full bg-brand sm:hidden"
                      aria-label="Recent"
                    />
                  )}
                  {item.recent && (
                    <span className="hidden rounded-full bg-brand/12 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-brand sm:inline-block">
                      Recent
                    </span>
                  )}
                </div>

                <span className="mt-1.5 font-amount text-xs font-bold tabular-nums text-brand sm:mt-2 sm:text-sm">
                  {formatNaira(item.priceNgn, { decimals: 0 })}
                </span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
