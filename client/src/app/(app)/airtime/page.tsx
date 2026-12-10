import type { Metadata } from "next";
import { AirtimeHero } from "@/components/airtime/hero";
import { dataPlans, networks } from "@/components/airtime/data";
import { PopularDataPlans } from "@/components/airtime/popular-data-plans";
import { PopularNetworks } from "@/components/airtime/popular-networks";
import { PurchasePanel } from "@/components/airtime/purchase-panel";
import { QuickActions } from "@/components/airtime/quick-actions";
import { RecentPurchases } from "@/components/airtime/recent-purchases";
import { ReferEarn } from "@/components/airtime/refer-earn";
import { SecurityNote } from "@/components/airtime/security-note";
import { UsageCard } from "@/components/airtime/usage-card";

export const metadata: Metadata = { title: "Airtime & Data" };

type SearchParams = Promise<{ tab?: string; network?: string; plan?: string }>;

/**
 * Figma 77:3015. Two columns (657 / 433, 13px gap) from xl.
 * The hero buttons, network tiles, plan "Buy" buttons and quick actions link here with
 * `?tab=`, `?network=` and `?plan=`, which only set the purchase panel's starting state.
 * Vertical gaps in the left column: hero to panel 16, panel to cards 14, cards to tabs 6.
 */
export default async function AirtimePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const tab = params.tab === "data" ? "data" : "airtime";
  const network = networks.find((n) => n.id === params.network)?.id ?? "mtn";
  const plan = dataPlans.find((p) => p.id === params.plan && p.network === network)?.id ?? "";

  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-x-[13px]">
      <div className="grid min-w-0 grid-cols-1 gap-3.5">
        <div className="grid grid-cols-1 gap-4">
          <AirtimeHero />
          {/* The key restarts the panel when a link changes the params. */}
          <PurchasePanel key={`${tab}-${network}-${plan}`} initialTab={tab} initialNetwork={network} initialPlan={plan} />
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          <div className="@container">
            <div className="grid grid-cols-1 gap-2.5 @min-[520px]:grid-cols-[minmax(0,412fr)_minmax(0,230fr)]">
              <PopularNetworks />
              <PopularDataPlans />
            </div>
          </div>
          <RecentPurchases />
        </div>
      </div>
      <div className="grid min-w-0 grid-cols-1 content-start gap-2.5">
        <div className="pb-[17px]"><UsageCard /></div>
        <QuickActions />
        <SecurityNote />
        <ReferEarn />
      </div>
    </div>
  );
}
