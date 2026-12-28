"use client";

import Link from "next/link";
import { ChevronRight, Headset, LockKeyhole, type LucideIcon } from "lucide-react";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";

export function PurchaseHelpCard({
  subtitle = "Support is available 24/7 for failed or delayed payments.",
  items,
  className,
}: {
  subtitle?: string;
  items?: { icon: LucideIcon; label: string }[];
  className?: string;
}) {
  const trustItems = items ?? [
    { icon: LockKeyhole, label: "Encrypted wallet payment" },
  ];

  return (
    <section aria-labelledby="purchase-help-title" className={cn(card, "p-4", className)}>
      <div className="flex items-center gap-2.5">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full bg-brand/10 text-brand"
          aria-hidden="true"
        >
          <Headset className="size-5" strokeWidth={1.8} />
        </span>
        <div>
          <h2 id="purchase-help-title" className="text-sm font-bold text-navy sm:text-base">
            Need a hand?
          </h2>
          <p className="mt-0.5 text-xs leading-5 text-navy/70">{subtitle}</p>
        </div>
      </div>
      <Link
        href="/support"
        className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control border border-brand/30 bg-white px-4 text-sm font-semibold text-brand transition-colors hover:bg-brand/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        Chat with support <ChevronRight className="size-4" aria-hidden="true" />
      </Link>
      <ul className="mt-3 flex flex-col gap-2">
        {trustItems.map(({ icon: Icon, label }) => (
          <li key={label} className="flex items-center gap-2 text-sm text-navy/75">
            <Icon className="size-4 shrink-0 text-brand" aria-hidden="true" />
            {label}
          </li>
        ))}
      </ul>
    </section>
  );
}
