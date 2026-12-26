import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";
import { legalDocs } from "@/content/legal";

const doc = legalDocs["aml-kyc"];

export const metadata: Metadata = {
  title: doc.title,
  description: doc.summary,
  alternates: { canonical: "/aml-kyc" },
};

export default function AmlKycPage() {
  return <LegalDocument doc={doc} />;
}
