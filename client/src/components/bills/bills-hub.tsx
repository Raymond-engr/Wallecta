"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronRight,
  Globe,
  Headset,
  LockKeyhole,
  ReceiptText,
  ShieldCheck,
  Trophy,
  Tv,
  Zap,
} from "lucide-react";
import { Sheet } from "@/components/app/sheet";
import { formatNaira } from "@/lib/money";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import type { BillHistoryRecord } from "@/types/api/bills";
import { BillHistoryCard } from "./history-card";
import { PurchaseWalletCard } from "./wallet-card";

const services = [
  {
    name: "Electricity",
    description: "Prepaid and postpaid meter payments.",
    href: "/bills/electricity",
    icon: Zap,
    iconClass: "bg-pending/25 text-navy",
  },
  {
    name: "TV & Cable",
    description: "Renew DStv, GOtv, StarTimes and more.",
    href: "/bills/cable",
    icon: Tv,
    iconClass: "bg-brand/10 text-brand",
  },
  {
    name: "Betting",
    description: "Top up funded betting wallets.",
    href: "/bills/betting",
    icon: Trophy,
    iconClass: "bg-success/20 text-success-strong",
  },
  {
    name: "Exam Pins",
    description: "Buy WAEC, NECO, NABTEB and NBAIS PINs.",
    href: "/bills/exam-pins",
    icon: ReceiptText,
    iconClass: "bg-danger/15 text-danger-strong",
  },
  {
    name: "International Airtime",
    description: "Send airtime to US, UK, Canada and UAE numbers.",
    href: "/bills/international-airtime",
    icon: Globe,
    iconClass: "bg-navy/10 text-navy",
  },
];

export function BillsHub() {
  const router = useRouter();
  const [retryRecord, setRetryRecord] = useState<BillHistoryRecord | null>(null);

  return (
    <div>
      <header className="mb-4">
        <h1 className="text-xl font-bold leading-tight tracking-[-0.02em] text-navy sm:text-2xl">
          Bills &amp; Utilities
        </h1>
        <p className="mt-1 text-sm text-navy/70">
          Pay electricity, renew TV, top up betting and buy exam PINs from one wallet.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
        <div className="min-w-0">
          <section aria-labelledby="buy-title" className={cn(card, "p-4 sm:p-5")}>
            <div className="flex items-start justify-between gap-3 border-b border-navy/10 pb-4">
              <div>
                <h2 id="buy-title" className="text-base font-bold text-navy sm:text-lg">
                  What would you like to pay?
                </h2>
                <p className="mt-1 text-sm text-navy/70">
                  Choose a service. Your wallet and PIN stay the same.
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand">
                <ReceiptText className="size-3.5" aria-hidden="true" /> 5 services
              </span>
            </div>

            <ul className="mt-4 flex flex-col gap-2" aria-label="Bill services">
              {services.map(({ name, description, href, icon: Icon, iconClass }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="group flex min-h-[64px] items-center gap-3 rounded-2xl border border-navy/15 bg-white px-3.5 py-3 transition-colors hover:border-brand/40 hover:bg-brand/[0.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <span
                      className={cn("grid size-10 shrink-0 place-items-center rounded-xl", iconClass)}
                      aria-hidden="true"
                    >
                      <Icon className="size-5" strokeWidth={1.8} />
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-sm font-bold leading-snug text-navy">{name}</span>
                      <span className="text-xs leading-5 text-navy/70">{description}</span>
                    </span>
                    <span
                      className="grid size-8 shrink-0 place-items-center rounded-full bg-navy/5 text-navy/70 transition-colors group-hover:bg-brand group-hover:text-white"
                      aria-hidden="true"
                    >
                      <ArrowRight className="size-4" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <PurchaseWalletCard />

          <BillHistoryCard title="Recent bills" onRetry={setRetryRecord} />

          <section aria-labelledby="help-title" className={cn(card, "p-4")}>
            <div className="flex items-center gap-2.5">
              <span
                className="grid size-10 shrink-0 place-items-center rounded-full bg-brand/10 text-brand"
                aria-hidden="true"
              >
                <Headset className="size-5" strokeWidth={1.8} />
              </span>
              <div>
                <h2 id="help-title" className="text-sm font-bold text-navy sm:text-base">
                  Need a hand?
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-navy/70">
                  Support is available 24/7 for failed or delayed payments.
                </p>
              </div>
            </div>
            <Link
              href="/support"
              className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control border border-brand/30 bg-white px-4 text-sm font-semibold text-brand transition-colors hover:bg-brand/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Chat with support <ChevronRight className="size-4" aria-hidden="true" />
            </Link>
            <ul className="mt-3 flex flex-col gap-2">
              <li className="flex items-center gap-2 text-sm text-navy/75">
                <ReceiptText className="size-4 shrink-0 text-brand" aria-hidden="true" />
                One wallet for every bill
              </li>
              <li className="flex items-center gap-2 text-sm text-navy/75">
                <ShieldCheck className="size-4 shrink-0 text-brand" aria-hidden="true" />
                Details confirmed before payment
              </li>
              <li className="flex items-center gap-2 text-sm text-navy/75">
                <LockKeyhole className="size-4 shrink-0 text-brand" aria-hidden="true" />
                Encrypted wallet payment
              </li>
            </ul>
          </section>
        </div>
      </div>

      <Sheet open={Boolean(retryRecord)} onClose={() => setRetryRecord(null)} title="Retry payment?">
        {retryRecord && (
          <div>
            <p className="text-sm leading-6 text-navy/75">
              This will reopen the same purchase with the service and recipient filled in so you can review
              before paying again.
            </p>

            <div className="mt-4 rounded-2xl border border-navy/10 bg-surface p-4 text-center">
              <p className="text-xs font-medium text-navy/70">Amount to pay</p>
              <p className="mt-1 font-amount text-[26px] font-bold tabular-nums text-navy">
                {formatNaira(retryRecord.amountNgn)}
              </p>
            </div>

            <dl className="mt-4 rounded-2xl border border-navy/10 bg-white px-4">
              {retryRecord.details.map((row) => (
                <div
                  key={row.label}
                  className="flex items-start justify-between gap-4 border-t border-navy/10 py-3 text-sm first:border-t-0"
                >
                  <dt className="text-navy/70">{row.label}</dt>
                  <dd className="text-right font-semibold text-navy">{row.value}</dd>
                </div>
              ))}
              {retryRecord.refundReason && (
                <div className="flex items-start justify-between gap-4 border-t border-navy/10 py-3 text-sm">
                  <dt className="text-navy/70">Previous refund</dt>
                  <dd className="text-right font-semibold text-navy">{retryRecord.refundReason}</dd>
                </div>
              )}
              <div className="flex items-start justify-between gap-4 border-t border-navy/10 py-3 text-sm">
                <dt className="text-navy/70">Payment method</dt>
                <dd className="text-right font-semibold text-navy">NGN Wallet</dd>
              </div>
            </dl>

            <button
              type="button"
              onClick={() => {
                const href = retryRecord.retryHref ?? "/bills/international-airtime";
                setRetryRecord(null);
                router.push(href);
              }}
              className="mt-4 min-h-12 w-full rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Review and retry
            </button>
            <p className="mt-2 text-center text-sm text-navy/70">
              You&apos;ll review and confirm the recipient before paying.
            </p>
          </div>
        )}
      </Sheet>
    </div>
  );
}
