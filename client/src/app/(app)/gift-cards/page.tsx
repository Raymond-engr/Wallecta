import type { Metadata } from "next";
import { PageHeader } from "@/components/app/page-header";
import { GiftCardPanel } from "@/components/gift-cards/gift-card-panel";
import { RecentGiftCardOrders } from "@/components/gift-cards/recent-orders";

export const metadata: Metadata = { title: "Gift Cards" };

/**
 * Distilled mobile-first Gift Cards screen (e-codes only).
 * Single centered column: GiftCardPanel -> RecentGiftCardOrders.
 */
export default function GiftCardsPage() {
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Gift Cards"
        description="Buy and sell gift cards from your NGN wallet."
      />
      <GiftCardPanel />
      <RecentGiftCardOrders />
    </div>
  );
}
