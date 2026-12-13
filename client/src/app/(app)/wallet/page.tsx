import type { Metadata } from "next";
import { BalanceCard } from "@/components/wallet/balance-card";
import { WalletTransactions } from "@/components/wallet/transactions";
import { WalletPanel } from "@/components/wallet/wallet-panel";

export const metadata: Metadata = { title: "Wallet" };

/**
 * Distilled mobile-first Wallet screen.
 * Mobile: BalanceCard -> WalletPanel -> Recent Wallet Activity.
 * Desktop (xl+): Two balanced columns (657fr / 433fr) matching /gift-cards, /crypto, and /transactions.
 */
export default function WalletPage() {
  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
      <div className="order-2 min-w-0 xl:order-1">
        <WalletPanel />
      </div>
      <div className="order-1 flex min-w-0 flex-col gap-4 xl:order-2">
        <BalanceCard showBonus />
        <div className="hidden xl:block">
          <WalletTransactions />
        </div>
      </div>
      <div className="order-3 min-w-0 xl:hidden">
        <WalletTransactions />
      </div>
    </div>
  );
}
