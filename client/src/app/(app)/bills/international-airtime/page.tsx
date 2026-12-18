import type { Metadata } from "next";
import { IntlAirtimePurchase } from "@/components/bills/intl-airtime-purchase";

export const metadata: Metadata = { title: "International Airtime" };

type SearchParams = Promise<{ retry?: string }>;

export default async function InternationalAirtimePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const params = await searchParams;

  return <IntlAirtimePurchase initialRetryId={params.retry} />;
}
