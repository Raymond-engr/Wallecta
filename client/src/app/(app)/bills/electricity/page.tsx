import type { Metadata } from "next";
import { ElectricityPurchase } from "@/components/bills/electricity-purchase";

export const metadata: Metadata = { title: "Electricity" };

type SearchParams = Promise<{
  disco?: string;
  provider?: string;
  meter?: string;
  customerId?: string;
  type?: string;
  amount?: string;
}>;

export default async function ElectricityPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  return (
    <ElectricityPurchase
      initialDisco={params.disco ?? params.provider}
      initialMeter={params.meter ?? params.customerId}
      initialType={params.type}
      initialAmount={params.amount}
    />
  );
}
