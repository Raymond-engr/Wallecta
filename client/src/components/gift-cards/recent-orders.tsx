"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { mapApiStatus, StatusBadge } from "@/components/app/status-badge";
import { EmptyState, ErrorFallback } from "@/components/app/state-notice";
import { formatNaira } from "@/lib/money";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetGiftCardOrdersQuery } from "@/store/api/servicesApi";
import { BrandLogo } from "./brand-logo";

export function RecentGiftCardOrders() {
  const { data, isLoading, isError, refetch } = useGetGiftCardOrdersQuery();
  const orders = (data?.data ?? []).slice(0, 4);

  return (
    <section aria-labelledby="recent-gift-cards" className={cn(card, "p-4")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="recent-gift-cards" className="text-sm font-bold text-navy sm:text-base">
          Recent Gift Card Orders
        </h2>
        <Link
          href="/transactions"
          className="inline-flex items-center gap-0.5 text-xs font-semibold text-brand hover:underline"
        >
          See all <ChevronRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      {isLoading && orders.length === 0 ? (
        <div className="mt-3 space-y-2.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-navy/5" />
          ))}
        </div>
      ) : isError && orders.length === 0 ? (
        <ErrorFallback
          compact
          className="mt-3"
          title="Unable to load gift card orders"
          onRetry={() => refetch()}
        />
      ) : orders.length === 0 ? (
        <EmptyState
          compact
          className="mt-3"
          imageSrc="/images/gift-cards/empty-orders.png"
          imageAlt="No gift card orders yet"
          title="No gift card orders yet"
          description="Buy or sell your first e-code above and track it here."
        />
      ) : (
        <ul className="mt-2 divide-y divide-navy/10">
          {orders.map((order) => (
            <li
              key={order.id}
              className="flex items-center justify-between gap-3 py-3 first:pt-2 last:pb-1"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <BrandLogo brandId={order.brandId} brandName={order.brandName} />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-xs font-bold text-navy">
                    <span className="truncate">
                      {order.brandName} (${order.amountUsd})
                    </span>
                    <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-semibold leading-none text-brand">
                      {order.side === "BUY" ? "Buy" : "Sell"}
                    </span>
                  </p>
                  <p className="truncate text-xs text-navy/70">
                    {order.country} &bull; {order.dateLabel}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-amount text-xs font-bold tabular-nums text-ink-strong">
                  {formatNaira(order.totalNgn)}
                </p>
                <div className="mt-0.5">
                  <StatusBadge status={mapApiStatus(order.status)} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
