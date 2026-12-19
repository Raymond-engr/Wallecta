import type { Metadata } from "next";
import { BettingPurchase } from "@/components/bills/betting-purchase";

export const metadata: Metadata = { title: "Betting" };

type SearchParams = Promise<{
  platform?: string;
  provider?: string;
  customerId?: string;
  account?: string;
  amount?: string;
}>;

export default async function BettingPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  return (
    <BettingPurchase
      initialPlatform={params.platform ?? params.provider}
      initialCustomerId={params.customerId ?? params.account}
      initialAmount={params.amount}
    />
  );
}
