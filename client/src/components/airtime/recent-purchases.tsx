"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { mapApiStatus, StatusBadge } from "@/components/app/status-badge";
import { EmptyState, ErrorFallback } from "@/components/app/state-notice";
import { formatNaira } from "@/lib/money";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetRecentAirtimePurchasesQuery } from "@/store/api/servicesApi";
import { networkById } from "./data";
import { NetworkLogo } from "./network-logo";

type Kind = "airtime" | "data";
const tabs: { id: Kind; label: string }[] = [
  { id: "airtime", label: "Airtime" },
  { id: "data", label: "Data" },
];

export function RecentPurchases() {
  const [kind, setKind] = useState<Kind>("airtime");
  const { data, isLoading, isError, refetch } = useGetRecentAirtimePurchasesQuery();
  const rows = (data?.data ?? []).filter((item) => item.kind === kind).slice(0, 4);

  return (
    <section aria-labelledby="recent-purchases" className={cn(card, "p-4")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="recent-purchases" className="text-sm font-bold text-navy sm:text-base">
          Recent Top-ups
        </h2>
        <Link href="/transactions" className="inline-flex items-center gap-0.5 text-xs font-semibold text-brand hover:underline">
          See all <ChevronRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      <div role="tablist" aria-label="Transaction type" className="mt-3 grid grid-cols-2 gap-1 rounded-xl border border-navy/10 bg-surface p-1">
        {tabs.map(({ id, label }) => {
          const active = kind === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setKind(id)}
              className={cn(
                "h-8 rounded-lg text-xs font-semibold transition-colors",
                active ? "bg-canvas text-brand shadow-xs" : "text-navy/65 hover:text-navy",
              )}
            >
              {label}
            </button>
          );
        })}
      </div>

      {isLoading && rows.length === 0 ? (
        <div className="mt-3 space-y-2.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-navy/5" />
          ))}
        </div>
      ) : isError && rows.length === 0 ? (
        <ErrorFallback
          compact
          className="mt-3"
          title="Unable to load recent top-ups"
          onRetry={() => refetch()}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          compact
          className="mt-3"
          imageSrc="/images/airtime/empty-topups.png"
          imageAlt="No top-ups yet"
          title={`No ${kind === "airtime" ? "airtime" : "data"} top-ups yet`}
          description={`Your recent ${kind === "airtime" ? "airtime" : "data bundle"} purchases will appear here.`}
        />
      ) : (
        <ul className="mt-2 divide-y divide-navy/10">
          {rows.map(({ id, date, network, phone, amountNgn, status }) => {
            const net = networkById[network];
            return (
              <li key={id} className="flex items-center justify-between gap-3 py-3 first:pt-2 last:pb-1">
                <div className="flex min-w-0 items-center gap-2.5">
                  <NetworkLogo network={net} className="size-9 shrink-0 rounded-full" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-navy">
                      {net.name} {kind === "airtime" ? "Airtime" : "Data"}
                    </p>
                    <p className="truncate text-xs text-navy/70">
                      <span className="font-amount tabular-nums">{phone}</span> &bull; {date}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-amount text-xs font-bold tabular-nums text-ink-strong">
                    {formatNaira(amountNgn)}
                  </p>
                  <div className="mt-0.5">
                    <StatusBadge status={mapApiStatus(status)} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
