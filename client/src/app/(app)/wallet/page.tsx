import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { BalanceCard } from "@/components/wallet/balance-card";
import { WalletTransactions } from "@/components/wallet/transactions";
import { WalletPanel } from "@/components/wallet/wallet-panel";

export const metadata: Metadata = { title: "Wallet" };

/**
 * Distilled mobile-first Wallet screen.
 * Single centered column: BalanceCard -> WalletPanel -> Recent Wallet Activity.
 */
export default function WalletPage() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Wallet"
        description="Fund, withdraw, or send money from your NGN wallet."
      />
      <BalanceCard showBonus />
      <WalletPanel />
      <WalletTransactions />
    </div>
  );
}
