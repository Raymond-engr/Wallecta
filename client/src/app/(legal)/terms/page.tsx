import type { Metadata } from "next";
import { LegalDocument } from "@/components/legal/legal-document";
import { legalDocs } from "@/content/legal";

const doc = legalDocs["terms"];

export const metadata: Metadata = {
  title: doc.title,
  description: doc.summary,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <LegalDocument doc={doc} />;
}
