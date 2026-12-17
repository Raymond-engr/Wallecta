import type { Metadata } from "next";
import { RightPaneArt } from "@/components/app/right-pane-art";
import { WalletQuickCard } from "@/components/airtime/wallet-quick-card";
import { GiftCardPanel } from "@/components/gift-cards/gift-card-panel";
import { RecentGiftCardOrders } from "@/components/gift-cards/recent-orders";

export const metadata: Metadata = { title: "Gift Cards" };

/**
 * Distilled mobile-first Gift Cards screen (e-codes only).
 * Mobile: GiftCardPanel -> RecentGiftCardOrders -> WalletQuickCard.
 * Desktop (xl+): Two balanced columns (657fr / 433fr) with WalletQuickCard + RecentGiftCardOrders on the right.
 */
export default function GiftCardsPage() {
  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
      <div className="min-w-0">
        <GiftCardPanel />
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="order-2 xl:order-1">
          <WalletQuickCard showBonus={false} />
        </div>
        <div className="order-1 xl:order-2">
          <RecentGiftCardOrders />
        </div>
        <div className="order-3">
          <RightPaneArt />
        </div>
      </div>
    </div>
  );
}
