"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { mapApiStatus, StatusBadge } from "@/components/app/status-badge";
import { formatNaira } from "@/lib/money";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetCryptoOrdersQuery } from "@/store/api/servicesApi";
import { CryptoAssetBadge } from "./asset-badge";

export function RecentCryptoOrders() {
  const { data, isLoading } = useGetCryptoOrdersQuery();
  const orders = (data?.data ?? []).slice(0, 4);

  return (
    <section aria-labelledby="recent-crypto-orders" className={cn(card, "p-4")}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="recent-crypto-orders" className="text-sm font-bold text-navy sm:text-base">
          Recent Crypto Orders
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
      ) : orders.length === 0 ? (
        <p className="mt-4 rounded-xl border border-navy/10 bg-surface px-3 py-4 text-center text-xs text-navy/70">
          No crypto orders yet. Buy to an external wallet or sell to Naira above.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-navy/10">
          {orders.map((order) => (
            <li
              key={order.id}
              className="flex items-center justify-between gap-3 py-3 first:pt-2 last:pb-1"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <CryptoAssetBadge asset={order.asset} size="sm" />
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 truncate text-xs font-bold text-navy">
                    <span className="font-amount truncate tabular-nums">{order.cryptoAmount}</span>
                    <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-semibold leading-none text-brand">
                      {order.side === "BUY" ? "Buy" : "Sell"}
                    </span>
                  </p>
                  <p className="truncate text-xs text-navy/70">
                    {order.network} &bull; {order.dateLabel}
                  </p>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-amount text-xs font-bold tabular-nums text-ink-strong">
                  {formatNaira(order.amountNgn)}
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
