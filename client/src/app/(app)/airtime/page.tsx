import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { dataPlans, networks } from "@/components/airtime/data";
import { PurchasePanel } from "@/components/airtime/purchase-panel";
import { RecentPurchases } from "@/components/airtime/recent-purchases";
import { WalletQuickCard } from "@/components/airtime/wallet-quick-card";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Airtime & Data" };

type SearchParams = Promise<{ tab?: string; network?: string; plan?: string }>;

/**
 * Distilled mobile-first Airtime & Data screen.
 * Mobile: PurchasePanel -> RecentPurchases -> WalletQuickCard.
 * Desktop (xl+): Two balanced columns (657fr / 433fr) with WalletQuickCard + RecentPurchases on the right.
 */
export default async function AirtimePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const tab = params.tab === "data" ? "data" : "airtime";
  const network = networks.find((n) => n.id === params.network)?.id ?? "mtn";
  const plan = dataPlans.find((p) => p.id === params.plan && p.network === network)?.id ?? "";

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
      <div className="min-w-0">
        {/* The key restarts the panel when query params change. */}
        <PurchasePanel key={`${tab}-${network}-${plan}`} initialTab={tab} initialNetwork={network} initialPlan={plan} />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="order-2 xl:order-1">
          <WalletQuickCard />
        </div>
        <div className="order-1 xl:order-2">
          <RecentPurchases />
        </div>
        <div className="order-3 hidden xl:block">
          <Link
            href="/bills"
            className={cn(
              card,
              "flex items-center justify-between gap-3 bg-surface p-3.5 transition-colors hover:border-brand/25 hover:bg-brand/5",
            )}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/10 p-1.5">
                <Image
                  src="/images/landing/service-airtime.png"
                  alt=""
                  width={32}
                  height={32}
                  className="size-full object-contain"
                />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-navy">Bills &amp; Utilities</p>
                <p className="truncate text-xs text-navy/70">Pay electricity, cable TV &amp; betting</p>
              </div>
            </div>
            <ChevronRight className="size-4 shrink-0 text-brand" aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
}
