import { amlKyc } from "./aml-kyc";
import { privacy } from "./privacy";
import { refundPolicy } from "./refund-policy";
import { terms } from "./terms";
import type { LegalDoc } from "./types";

export const legalDocs: Record<LegalDoc["slug"], LegalDoc> = {
  terms,
  privacy,
  "aml-kyc": amlKyc,
  "refund-policy": refundPolicy,
};

export { legalEntity, legalReviewed } from "./entity";
export type { LegalBlock, LegalDoc, LegalSection } from "./types";
