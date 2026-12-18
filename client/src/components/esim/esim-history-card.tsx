"use client";

import Link from "next/link";
import { ChevronRight, Globe } from "lucide-react";
import { mapApiStatus, StatusBadge } from "@/components/app/status-badge";
import { formatNaira } from "@/lib/money";
import { card } from "@/lib/styles";
import { useGetEsimOrdersQuery } from "@/store/api/servicesApi";
import type { EsimOrderRecord } from "@/types/api/esim";

type Props = {
  limit?: number;
  seeAllHref?: string;
  onInstall: (order: EsimOrderRecord) => void;
  onTopup: (order: EsimOrderRecord) => void;
  onRetry: (order: EsimOrderRecord) => void;
};

export function EsimHistoryCard({
  limit = 3,
  seeAllHref = "/transactions",
  onInstall,
  onTopup,
  onRetry,
}: Props) {
  const { data, isLoading, isError, refetch } = useGetEsimOrdersQuery();
  const rows = (data?.data ?? []).slice(0, limit);

  return (
    <section aria-labelledby="esim-history-title" className={card + " p-4"}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="esim-history-title" className="text-sm font-bold text-navy sm:text-base">
          Recent eSIMs
        </h2>
        <Link
          href={seeAllHref}
          className="-mr-2 inline-flex min-h-11 items-center gap-0.5 px-2 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          See all <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {isLoading && rows.length === 0 ? (
        <div className="mt-3 space-y-2.5">
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-20 animate-pulse rounded-xl bg-navy/5" />
          ))}
        </div>
      ) : isError && rows.length === 0 ? (
        <div className="mt-3 rounded-xl border border-navy/10 bg-surface p-3 text-sm text-navy/75">
          <p>We couldn&apos;t load your eSIM orders.</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-brand underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-3 rounded-xl border border-navy/10 bg-surface p-4 text-sm leading-6 text-navy/75">
          No eSIMs yet. Your plans, QR codes and top-ups will appear here after purchase.
        </p>
      ) : (
        <ul className="mt-1 divide-y divide-navy/10">
          {rows.map((order) => {
            const canInstall = order.status === "SUCCESS" && Boolean(order.activation);
            const canRetry = order.status === "REFUNDED" || order.status === "FAILED";
            const canTopup = order.status === "SUCCESS";
            return (
              <li key={order.id} className="py-3 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand"
                      aria-hidden="true"
                    >
                      <Globe className="size-4" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold leading-snug text-navy">
                        {order.destinationName}
                      </p>
                      <p className="mt-0.5 break-words text-xs leading-5 text-navy/70">
                        {order.dataLabel} · {order.validityDays} days
                      </p>
                      <p className="mt-0.5 break-words text-xs leading-5 text-navy/70">
                        {order.dateLabel} · {order.activeUntilLabel}
                      </p>
                      {order.refundReason && (
                        <p className="mt-1 break-words text-xs font-medium leading-5 text-danger-strong">
                          {order.refundReason}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1 text-right">
                    <p className="font-amount text-sm font-bold tabular-nums text-navy">
                      {formatNaira(order.amountNgn)}
                    </p>
                    <StatusBadge status={mapApiStatus(order.status)} />
                  </div>
                </div>

                {(canInstall || canTopup || canRetry) && (
                  <div className="-ml-2 mt-1 flex flex-wrap items-center gap-x-1">
                    {canInstall && (
                      <button
                        type="button"
                        onClick={() => onInstall(order)}
                        aria-label={`Install eSIM for ${order.destinationName}`}
                        aria-haspopup="dialog"
                        className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        Install eSIM
                      </button>
                    )}
                    {canTopup && (
                      <button
                        type="button"
                        onClick={() => onTopup(order)}
                        aria-label={`Top up eSIM for ${order.destinationName}`}
                        aria-haspopup="dialog"
                        className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        Top up
                      </button>
                    )}
                    {canRetry && (
                      <button
                        type="button"
                        onClick={() => onRetry(order)}
                        aria-label={`Retry eSIM purchase for ${order.destinationName}`}
                        className="inline-flex min-h-11 items-center px-2 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
