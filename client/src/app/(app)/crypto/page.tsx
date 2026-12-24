import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WalletQuickCard } from "@/components/airtime/wallet-quick-card";
import { CryptoTradePanel } from "@/components/crypto/crypto-trade-panel";
import { RecentCryptoOrders } from "@/components/crypto/recent-orders";
import { SecurityKyc } from "@/components/crypto/security-kyc";
import { isCompanion } from "@/lib/app-mode";

export const metadata: Metadata = { title: "Crypto" };

/**
 * Distilled mobile-first Crypto screen (main site only).
 * Mobile: CryptoTradePanel -> RecentCryptoOrders -> WalletQuickCard -> SecurityKyc.
 * Desktop (xl+): Two balanced columns (657fr / 433fr) with WalletQuickCard, RecentCryptoOrders, and SecurityKyc on the right.
 */
export default function CryptoPage() {
  if (isCompanion) {
    notFound();
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
      <div className="min-w-0">
        <CryptoTradePanel />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="order-2 xl:order-1">
          <WalletQuickCard showBonus={false} />
        </div>
        <div className="order-1 xl:order-2">
          <RecentCryptoOrders />
        </div>
        <div className="order-3">
          <SecurityKyc />
        </div>
      </div>
    </div>
  );
}
