export type LegalBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] };

export interface LegalSection {
  id: string;
  title: string;
  blocks: LegalBlock[];
}

export interface LegalDoc {
  slug: "terms" | "privacy" | "aml-kyc" | "refund-policy";
  title: string;
  summary: string;
  /** ISO date of the last change to the text. Update it whenever the text changes. */
  updated: string;
  sections: LegalSection[];
}

export const p = (text: string): LegalBlock => ({ type: "p", text });
export const ul = (...items: string[]): LegalBlock => ({ type: "ul", items });
export const table = (head: string[], rows: string[][]): LegalBlock => ({ type: "table", head, rows });
