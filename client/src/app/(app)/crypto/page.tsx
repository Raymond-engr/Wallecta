import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/app/page-header";
import { CryptoTradePanel } from "@/components/crypto/crypto-trade-panel";
import { RecentCryptoOrders } from "@/components/crypto/recent-orders";
import { SecurityKyc } from "@/components/crypto/security-kyc";
import { isCompanion } from "@/lib/app-mode";

export const metadata: Metadata = { title: "Crypto" };

/**
 * Distilled mobile-first Crypto screen (main site only).
 * Single centered column: CryptoTradePanel -> RecentCryptoOrders -> SecurityKyc.
 */
export default function CryptoPage() {
  if (isCompanion) {
    notFound();
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Crypto" description="Buy and sell crypto from your NGN wallet." />
      <CryptoTradePanel />
      <RecentCryptoOrders />
      <SecurityKyc />
    </div>
  );
}
