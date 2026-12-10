import type { Status } from "@/components/app/status-badge";
import { categories, type Category, type Transaction } from "./data";

export type Filters = {
  query: string;
  /** Kept for the API call; the sample rows are not date-filtered. */
  range: string;
  category: Category | "All";
  status: Status | "All";
  amount: string;
};

export const defaultFilters: Filters = { query: "", range: "30d", category: "All", status: "All", amount: "all" };

type Option = { value: string; label: string };

export const dateRanges: Option[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
];
export const typeOptions: Option[] = [
  { value: "All", label: "All types" },
  ...categories.map((c) => ({ value: c, label: c })),
];
export const statusOptions: Option[] = [
  { value: "All", label: "All statuses" },
  { value: "Completed", label: "Completed" },
  { value: "Pending", label: "Pending" },
  { value: "Failed", label: "Failed" },
];
/** Range choices are not in the design (only "All amounts" is). Confirm with the designer. */
export const amountOptions: (Option & { min: number; max: number })[] = [
  { value: "all", label: "All amounts", min: 0, max: Infinity },
  { value: "low", label: "Under ₦10,000", min: 0, max: 10000 },
  { value: "mid", label: "₦10,000 to ₦100,000", min: 10000, max: 100000 },
  { value: "high", label: "Over ₦100,000", min: 100000, max: Infinity },
];

/** True when anything other than the date range narrows the list. */
export function isFiltered(f: Filters) {
  return f.query.trim() !== "" || f.category !== "All" || f.status !== "All" || f.amount !== "all";
}

export function filterTransactions(rows: Transaction[], f: Filters) {
  const q = f.query.trim().toLowerCase();
  const amount = amountOptions.find((o) => o.value === f.amount) ?? amountOptions[0];
  return rows.filter(
    (r) =>
      (f.category === "All" || r.category === f.category) &&
      (f.status === "All" || r.status === f.status) &&
      r.amount >= amount.min &&
      (r.amount < amount.max || amount.max === Infinity) &&
      (!q || [r.id, r.description, r.category].some((v) => v.toLowerCase().includes(q))),
  );
}
