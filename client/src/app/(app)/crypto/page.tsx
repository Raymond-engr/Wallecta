import type { Metadata } from "next";
import { Hero } from "@/components/crypto/hero";
import { Markets } from "@/components/crypto/markets";
import { PortfolioOverview } from "@/components/crypto/portfolio-overview";
import { PortfolioSummary } from "@/components/crypto/portfolio-summary";
import { QuickActions } from "@/components/crypto/quick-actions";
import { RecentTransactions } from "@/components/crypto/recent-transactions";
import { SecurityKyc } from "@/components/crypto/security-kyc";
import { SupportedAssets } from "@/components/crypto/supported-assets";
import { TradePromo } from "@/components/crypto/trade-promo";

export const metadata: Metadata = { title: "Crypto" };

/** Figma 36:38. Two columns (657 / 433, 13px gap) from xl. */
export default function CryptoPage() {
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-x-[13px]">
      <div className="grid min-w-0 grid-cols-1 gap-3.5">
        <div className="grid grid-cols-1 gap-2">
          <Hero />
          <SupportedAssets />
        </div>
        <div className="@container">
          <div className="grid grid-cols-1 gap-4 @min-[620px]:grid-cols-[minmax(0,1fr)_180px]">
            <Markets />
            <PortfolioOverview />
          </div>
        </div>
        <RecentTransactions />
      </div>
      <div className="grid min-w-0 grid-cols-1 content-start gap-2.5 xl:pt-[11px]">
        <PortfolioSummary />
        <QuickActions />
        <SecurityKyc />
        <TradePromo />
      </div>
    </div>
  );
}
