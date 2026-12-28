import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";
import { legalDocs } from "@/content/legal";

const doc = legalDocs["privacy"];

export const metadata: Metadata = {
  title: doc.title,
  description: doc.summary,
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <LegalDocument doc={doc} />;
}
