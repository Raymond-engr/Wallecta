import type { Metadata } from "next";
import { ExamPinsPurchase } from "@/components/bills/exam-pins-purchase";

export const metadata: Metadata = { title: "Exam Pins" };

type SearchParams = Promise<{ exam?: string; qty?: string }>;

export default async function ExamPinsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  return <ExamPinsPurchase initialExam={params.exam} initialQty={params.qty} />;
}
