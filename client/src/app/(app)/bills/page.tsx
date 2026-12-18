import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BillsHub } from "@/components/bills/bills-hub";

export const metadata: Metadata = { title: "Bills & Utilities" };

type SearchParams = Promise<{ category?: string; provider?: string }>;

const categoryRoutes: Record<string, string> = {
  electricity: "/bills/electricity",
  cable: "/bills/cable",
  tv: "/bills/cable",
  "tv-cable": "/bills/cable",
  betting: "/bills/betting",
  exam: "/bills/exam-pins",
  "exam-pins": "/bills/exam-pins",
  international: "/bills/international-airtime",
  intl: "/bills/international-airtime",
  "international-airtime": "/bills/international-airtime",
};

/**
 * Bills & Utilities hub. Category links redirect straight to their service
 * page, forwarding a provider hint when one is present.
 */
export default async function BillsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const category = params.category?.toLowerCase();
  if (category && categoryRoutes[category]) {
    const query = params.provider ? `?provider=${encodeURIComponent(params.provider)}` : "";
    redirect(`${categoryRoutes[category]}${query}`);
  }

  return <BillsHub />;
}
