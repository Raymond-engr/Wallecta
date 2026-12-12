import type { Metadata } from "next";
import { KycStatusStrip } from "@/components/dashboard/kyc-status-strip";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { ServiceStories } from "@/components/dashboard/service-stories";
import { WalletOverview } from "@/components/dashboard/wallet-overview";
import { BalanceCard } from "@/components/wallet/balance-card";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * Mobile-first PalmPay/OPay-inspired dashboard:
 * Mobile order: BalanceCard -> KycStatusStrip -> Services -> ServiceStories -> RecentTransactions -> WalletOverview.
 * Desktop (xl+) uses two columns with ServiceStories filling the space below RecentTransactions.
 */
export default function DashboardPage() {
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,636fr)_minmax(0,448fr)] xl:items-start xl:gap-6">
      <div className="contents xl:flex xl:min-w-0 xl:flex-col xl:gap-4">
        <div className="order-1 xl:order-none"><BalanceCard /></div>
        <div className="order-2 xl:order-none"><KycStatusStrip /></div>
        <div className="order-3 xl:order-none"><QuickActions /></div>
      </div>
      <div className="contents xl:flex xl:min-w-0 xl:flex-col xl:gap-4">
        <div className="order-5 xl:order-none"><RecentTransactions /></div>
        <div className="order-4 xl:order-none"><ServiceStories /></div>
      </div>
      <div className="order-6 min-w-0 xl:order-none xl:col-span-2">
        <WalletOverview />
      </div>
    </div>
  );
}
