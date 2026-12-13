import { isCompanion } from "@/lib/app-mode";
import type { TransactionCategory, TransactionStatus } from "@/types/api/wallet";

export type CategoryFilter = "ALL" | TransactionCategory;
export type StatusFilter = "ALL" | TransactionStatus;

export interface TransactionFilterState {
  search: string;
  category: CategoryFilter;
  status: StatusFilter;
}

export const defaultTransactionFilters: TransactionFilterState = {
  search: "",
  category: "ALL",
  status: "ALL",
};

export const categoryFilterOptions: { value: CategoryFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "DEPOSIT", label: "Deposits" },
  { value: "WITHDRAWAL", label: "Withdrawals" },
  { value: "P2P", label: "P2P" },
  { value: "BILLS", label: "Bills & Airtime" },
  { value: "GIFTCARD", label: "Gift Cards" },
  { value: "ESIM", label: "eSIM" },
  { value: "FLIGHT", label: "Flights" },
  { value: "CARD", label: "Cards" },
  ...(!isCompanion ? [{ value: "CRYPTO" as const, label: "Crypto" }] : []),
];

export const statusFilterOptions: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All statuses" },
  { value: "SUCCESS", label: "Completed" },
  { value: "PROCESSING", label: "Processing" },
  { value: "PENDING", label: "Pending" },
  { value: "FAILED", label: "Failed" },
  { value: "REFUNDED", label: "Refunded" },
];

export function hasActiveFilters(filters: TransactionFilterState): boolean {
  return (
    filters.search.trim() !== "" ||
    filters.category !== "ALL" ||
    filters.status !== "ALL"
  );
}
