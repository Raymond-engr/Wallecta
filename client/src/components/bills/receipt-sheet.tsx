"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Sheet } from "@/components/app/sheet";
import { mapApiStatus, StatusBadge } from "@/components/app/status-badge";
import { formatNaira } from "@/lib/money";
import type { BillHistoryRecord, BillHistoryService } from "@/types/api/bills";

const TITLES: Record<BillHistoryService, string> = {
  electricity: "Electricity receipt",
  cable: "TV & cable receipt",
  betting: "Betting receipt",
  "exam-pins": "Exam PINs receipt",
  "intl-airtime": "International airtime receipt",
};

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const timeout = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timeout.current) window.clearTimeout(timeout.current);
    };
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      if (timeout.current) window.clearTimeout(timeout.current);
      timeout.current = window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable — users can still select the text */
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-brand/25 bg-white px-3 text-xs font-semibold text-brand transition-colors hover:bg-brand/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    >
      {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}

export function ReceiptSheet({
  record,
  onClose,
}: {
  record: BillHistoryRecord | null;
  onClose: () => void;
}) {
  const titleId = useId();

  return (
    <Sheet open={Boolean(record)} onClose={onClose} title={record ? TITLES[record.service] : "Receipt"}>
      {record && (
        <div>
          <div className="rounded-2xl border border-navy/10 bg-surface p-4 text-center">
            <p className="text-xs font-medium text-navy/70">Amount</p>
            <p className="mt-1 font-amount text-[26px] font-bold tabular-nums text-navy">
              {formatNaira(record.amountNgn)}
            </p>
            <div className="mt-2 flex justify-center">
              <StatusBadge status={mapApiStatus(record.status)} />
            </div>
          </div>

          {record.refundReason && (
            <p
              role="status"
              className="mt-3 rounded-control border border-danger/25 bg-danger/10 px-3 py-2 text-sm text-navy"
            >
              <span className="font-semibold">Refunded:</span> {record.refundReason}. The amount was returned to
              your NGN wallet.
            </p>
          )}

          {record.token && (
            <div className="mt-3 rounded-2xl border border-brand/25 bg-brand/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p id={`${titleId}-token`} className="text-xs font-semibold uppercase tracking-wide text-navy/70">
                  Electricity token
                </p>
                <CopyButton text={record.token} label="Copy token" />
              </div>
              <p
                aria-describedby={`${titleId}-token`}
                className="mt-2 break-all font-amount text-lg font-bold tabular-nums text-navy"
              >
                {record.token}
              </p>
              <p className="mt-2 text-xs leading-5 text-navy/70">
                Token also sent by SMS to your registered phone. Keep this token for your meter; it stays
                available in your bill history.
              </p>
            </div>
          )}

          {record.pins && record.pins.length > 0 && (
            <div className="mt-3 rounded-2xl border border-brand/25 bg-brand/5 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-navy/70">Voucher PINs</p>
                <CopyButton
                  text={record.pins.map((item) => `${item.pin} (${item.serial})`).join("\n")}
                  label="Copy all PINs"
                />
              </div>
              <ul className="mt-2 divide-y divide-navy/10">
                {record.pins.map((item, index) => (
                  <li key={`${item.pin}-${index}`} className="flex flex-wrap items-center justify-between gap-2 py-2">
                    <div>
                      <p className="font-amount text-sm font-bold tabular-nums text-navy">{item.pin}</p>
                      <p className="text-xs text-navy/70">Serial {item.serial}</p>
                    </div>
                    <CopyButton text={item.pin} label="Copy PIN" />
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-xs leading-5 text-navy/70">
                These PINs stay available in your bill history.
              </p>
            </div>
          )}

          <dl className="mt-3 rounded-2xl border border-navy/10 bg-white px-4">
            {record.details.map((row) => (
              <div
                key={row.label}
                className="flex items-start justify-between gap-4 border-t border-navy/10 py-3 text-sm first:border-t-0"
              >
                <dt className="text-navy/70">{row.label}</dt>
                <dd className="text-right font-semibold text-navy">{row.value}</dd>
              </div>
            ))}
            <div className="flex items-start justify-between gap-4 border-t border-navy/10 py-3 text-sm">
              <dt className="text-navy/70">Reference</dt>
              <dd className="break-all text-right font-amount font-semibold tabular-nums text-navy">
                {record.reference}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-4 border-t border-navy/10 py-3 text-sm">
              <dt className="text-navy/70">Date</dt>
              <dd className="text-right font-semibold text-navy">{record.dateLabel}</dd>
            </div>
          </dl>

          <button
            type="button"
            onClick={onClose}
            className="mt-4 min-h-12 w-full rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            Done
          </button>
        </div>
      )}
    </Sheet>
  );
}
