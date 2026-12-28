"use client";

import Link from "next/link";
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
import { PageHeader } from "@/components/app/page-header";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";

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
  return (
    <div>
      <PageHeader
        className="mb-4"
        title="Bills & Utilities"
        description="Pay electricity, TV, betting, exam PINs and international airtime."
        trailing={
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand">
            <ReceiptText className="size-3.5" aria-hidden="true" /> 5 services
          </span>
        }
      />

      <div className="flex flex-col gap-4">
        <section aria-label="Pay a bill" className={cn(card, "p-4 sm:p-5")}>
            <ul className="flex flex-col gap-2" aria-label="Bill services">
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
  );
}
