import type { Metadata } from "next";
import { EsimPurchase } from "@/components/esim/esim-purchase";

export const metadata: Metadata = { title: "Travel eSIMs" };

type SearchParams = Promise<{
  destination?: string;
  plan?: string;
  email?: string;
}>;

export default async function EsimPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  return (
    <EsimPurchase
      initialDestination={params.destination}
      initialPlan={params.plan}
      initialEmail={params.email}
    />
  );
}
