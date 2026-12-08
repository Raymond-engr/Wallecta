import type { Metadata } from "next";
import { KycBanner } from "@/components/dashboard/kyc-banner";
import { PopularServices } from "@/components/dashboard/popular-services";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { WalletOverview } from "@/components/dashboard/wallet-overview";
import { Welcome } from "@/components/dashboard/welcome";
import { BalanceCard } from "@/components/wallet/balance-card";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * Figma 18:17. On xl+ there are two independent columns (636 / 448, 22px gap).
 * Below xl the columns are flattened with `contents` and re-ordered with
 * `order-*` so the balance comes right after the welcome card.
 */
export default function DashboardPage() {
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,636fr)_minmax(0,448fr)] xl:items-start xl:gap-x-[22px]">
      <div className="contents xl:flex xl:min-w-0 xl:flex-col xl:gap-6">
        <div className="order-1 xl:order-none"><Welcome firstName="Vivian" /></div>
        <div className="order-3 xl:order-none"><QuickActions /></div>
        <div className="order-4 xl:order-none"><PopularServices /></div>
        <div className="order-6 xl:order-none"><WalletOverview /></div>
      </div>
      <div className="contents xl:flex xl:min-w-0 xl:flex-col xl:gap-6">
        <div className="order-2 xl:order-none"><BalanceCard /></div>
        <div className="order-5 xl:order-none"><RecentTransactions /></div>
        <div className="order-7 xl:order-none"><KycBanner /></div>
      </div>
    </div>
  );
}
