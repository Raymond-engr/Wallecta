import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";
import { legalDocs } from "@/content/legal";

const doc = legalDocs["refund-policy"];

export const metadata: Metadata = {
  title: doc.title,
  description: doc.summary,
  alternates: { canonical: "/refund-policy" },
};

export default function RefundPolicyPage() {
  return <LegalDocument doc={doc} />;
}
