import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { KycStatusStrip } from "@/components/dashboard/kyc-status-strip";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { RecentTransactions } from "@/components/dashboard/recent-transactions";
import { ServiceStories } from "@/components/dashboard/service-stories";
import { WalletOverview } from "@/components/dashboard/wallet-overview";
import { BalanceCard } from "@/components/wallet/balance-card";

export const metadata: Metadata = { title: "Dashboard" };

/**
 * Mobile-first PalmPay/OPay-inspired dashboard.
 * Single centered column: BalanceCard -> KycStatusStrip -> QuickActions -> WalletOverview -> ServiceStories -> RecentTransactions.
 */
export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Dashboard"
        description="Your balance, quick actions, and recent activity at a glance."
      />
      <BalanceCard />
      <KycStatusStrip />
      <QuickActions />
      <WalletOverview />
      <ServiceStories />
      <RecentTransactions />
    </div>
  );
}
