"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronRight, Globe, ReceiptText, Trophy, Tv, Zap } from "lucide-react";
import { mapApiStatus, StatusBadge } from "@/components/app/status-badge";
import { formatNaira } from "@/lib/money";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetBillHistoryQuery } from "@/store/api/servicesApi";
import type { BillHistoryRecord, BillHistoryService } from "@/types/api/bills";
import { ReceiptSheet } from "./receipt-sheet";

const ICONS: Record<BillHistoryService, typeof Zap> = {
  electricity: Zap,
  cable: Tv,
  betting: Trophy,
  "exam-pins": ReceiptText,
  "intl-airtime": Globe,
};

const ICON_STYLES: Record<BillHistoryService, string> = {
  electricity: "bg-pending/25 text-navy",
  cable: "bg-brand/10 text-brand",
  betting: "bg-success/20 text-success-strong",
  "exam-pins": "bg-danger/15 text-danger-strong",
  "intl-airtime": "bg-navy/10 text-navy",
};

type Props = {
  title?: string;
  service?: BillHistoryService | BillHistoryService[];
  limit?: number;
  seeAllHref?: string | null;
  onRetry?: (record: BillHistoryRecord) => void;
  onRepeat?: (record: BillHistoryRecord) => void;
  repeatLabel?: string;
  className?: string;
};

export function BillHistoryCard({
  title = "Recent bills",
  service,
  limit = 3,
  seeAllHref = "/transactions",
  onRetry,
  onRepeat,
  repeatLabel = "Fund again",
  className,
}: Props) {
  const { data, isLoading, isError, refetch } = useGetBillHistoryQuery();
  const [activeRecord, setActiveRecord] = useState<BillHistoryRecord | null>(null);

  const rows = useMemo(() => {
    const services = service ? (Array.isArray(service) ? service : [service]) : null;
    return (data?.data ?? [])
      .filter((item) => !services || services.includes(item.service))
      .slice(0, limit);
  }, [data, limit, service]);

  return (
    <section aria-label={title} className={cn(card, "p-4", className)}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-navy sm:text-base">{title}</h2>
        {seeAllHref && (
          <Link
            href={seeAllHref}
            className="inline-flex min-h-11 items-center gap-0.5 -mr-2 px-2 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            See all <ChevronRight className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>

      {isLoading && rows.length === 0 ? (
        <div className="mt-3 space-y-2.5">
          {[0, 1, 2].map((index) => (
            <div key={index} className="h-14 animate-pulse rounded-xl bg-navy/5" />
          ))}
        </div>
      ) : isError && rows.length === 0 ? (
        <div className="mt-3 rounded-xl border border-navy/10 bg-surface p-3 text-sm text-navy/75">
          <p>We couldn&apos;t load your recent payments.</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-brand underline underline-offset-2"
          >
            Try again
          </button>
        </div>
      ) : rows.length === 0 ? (
        <p className="mt-3 rounded-xl border border-navy/10 bg-surface p-4 text-sm text-navy/75">
          No payments yet. Completed and refunded bills will appear here with their receipts.
        </p>
      ) : (
        <ul className="mt-1 divide-y divide-navy/10">
          {rows.map((record) => {
            const Icon = ICONS[record.service];
            const canRetry = record.status === "FAILED" || record.status === "REFUNDED";
            const retryTarget = record.retryHref;
            const showRetry = canRetry && Boolean(onRetry || retryTarget);
            const showRepeat = !showRetry && Boolean(onRepeat && record.status === "SUCCESS");
            const statusLabel = mapApiStatus(record.status);
            const receiptLabel =
              record.token || (record.pins && record.pins.length > 0) ? "View receipt" : "Receipt";
            return (
              <li key={record.id} className="py-3 last:pb-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <span
                      className={cn("mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl", ICON_STYLES[record.service])}
                      aria-hidden="true"
                    >
                      <Icon className="size-4" strokeWidth={1.8} />
                    </span>
                    <div className="min-w-0">
                      <p className="break-words text-sm font-bold leading-snug text-navy">{record.title}</p>
                      <p className="mt-0.5 break-words font-amount text-xs text-navy/70">{record.subtitle}</p>
                      {record.refundReason && (
                        <p className="mt-1 break-words text-xs font-medium text-danger-strong">{record.refundReason}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1 text-right">
                    <p className="font-amount text-sm font-bold tabular-nums text-navy">
                      {formatNaira(record.amountNgn)}
                    </p>
                    <StatusBadge status={statusLabel} />
                  </div>
                </div>

                <div className="mt-1 flex items-center justify-between gap-2">
                  {showRetry ? (
                    onRetry ? (
                      <button
                        type="button"
                        onClick={() => onRetry(record)}
                        aria-label={`Retry ${record.title}`}
                        aria-haspopup="dialog"
                        className="-mr-2 ml-auto inline-flex min-h-11 items-center px-2 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        Retry
                      </button>
                    ) : (
                      <Link
                        href={retryTarget ?? "#"}
                        aria-label={`Retry ${record.title}`}
                        className="-mr-2 ml-auto inline-flex min-h-11 items-center px-2 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        Retry
                      </Link>
                    )
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setActiveRecord(record)}
                        aria-label={`View receipt for ${record.title}`}
                        className="-ml-2 inline-flex min-h-11 items-center px-2 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        {receiptLabel}
                      </button>
                      {showRepeat && onRepeat && (
                        <button
                          type="button"
                          onClick={() => onRepeat(record)}
                          aria-label={`${repeatLabel} for ${record.title}`}
                          aria-haspopup="dialog"
                          className="-mr-2 inline-flex min-h-11 items-center px-2 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                        >
                          {repeatLabel}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <ReceiptSheet record={activeRecord} onClose={() => setActiveRecord(null)} />
    </section>
  );
}
