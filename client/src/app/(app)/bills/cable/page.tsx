import type { Metadata } from "next";
import { CablePurchase } from "@/components/bills/cable-purchase";

export const metadata: Metadata = { title: "TV & Cable" };

type SearchParams = Promise<{
  provider?: string;
  plan?: string;
  customerId?: string;
  smartcard?: string;
  months?: string;
}>;

export default async function CablePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  return (
    <CablePurchase
      initialProvider={params.provider}
      initialPlan={params.plan}
      initialCustomerId={params.customerId ?? params.smartcard}
      initialMonths={params.months}
    />
  );
}
