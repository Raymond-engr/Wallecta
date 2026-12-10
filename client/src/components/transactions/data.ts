import type { Status } from "@/components/app/status-badge";

export const categories = ["Gift Cards", "Crypto", "Airtime", "Data", "Deposits", "Withdrawals"] as const;
export type Category = (typeof categories)[number];

export type Transaction = {
  id: string;
  description: string;
  category: Category;
  /** Naira. */
  amount: number;
  fee: number;
  date: string;
  time: string;
  status: Status;
};

/** Sample rows from the design (Figma 76:2760); replace with API data. */
export const transactions: Transaction[] = [
  { id: "TXN-20260428-001", description: "Gift Card Purchase", category: "Gift Cards", amount: 50000, fee: 750, date: "Aug 28, 2026", time: "10:24 AM", status: "Completed" },
  { id: "TXN-20260428-002", description: "Bitcoin Purchase", category: "Crypto", amount: 150000, fee: 1500, date: "Aug 28, 2026", time: "08:45 AM", status: "Completed" },
  { id: "TXN-20260428-003", description: "Airtime Top-up", category: "Airtime", amount: 5000, fee: 0, date: "Aug 28, 2026", time: "07:34 AM", status: "Completed" },
  { id: "TXN-20260428-004", description: "Data Purchase", category: "Data", amount: 10000, fee: 0, date: "Aug 28, 2026", time: "04:21 PM", status: "Pending" },
  { id: "TXN-20260427-045", description: "Wallet deposit", category: "Deposits", amount: 100000, fee: 0, date: "Aug 27, 2026", time: "02:16 AM", status: "Completed" },
  { id: "TXN-20260427-044", description: "USDT Purchase", category: "Crypto", amount: 75000, fee: 1000, date: "Aug 27, 2026", time: "11:04 AM", status: "Failed" },
  { id: "TXN-20260427-043", description: "Withdrawal", category: "Withdrawals", amount: 200000, fee: 500, date: "Aug 27, 2026", time: "09:47 AM", status: "Completed" },
];

/** Totals for the unfiltered list (Figma "Showing 1-8 of 2,052 transactions", last page 257). */
export const totalTransactions = 2052;
export const pageSize = 8;

/** Count beside each category tab (Figma 76:2724). */
export const categoryCounts: Record<Category, number> = {
  "Gift Cards": 542,
  Crypto: 318,
  Airtime: 286,
  Data: 241,
  Deposits: 198,
  Withdrawals: 167,
};

export const naira = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" });

/** Insights: Transaction Breakdown (Figma 76:2646). The design's percentages add up to 99. */
export const breakdown = [
  { label: "Gift Card", percent: 26, stroke: "stroke-brand", dot: "bg-brand" },
  { label: "Crypto", percent: 15, stroke: "stroke-lavender", dot: "bg-lavender" },
  { label: "Airtime", percent: 14, stroke: "stroke-chart-sky", dot: "bg-chart-sky" },
  { label: "Data", percent: 12, stroke: "stroke-chart-azure", dot: "bg-chart-azure" },
  { label: "Deposits", percent: 10, stroke: "stroke-chart-amber", dot: "bg-chart-amber" },
  { label: "Withdrawal", percent: 8, stroke: "stroke-chart-green", dot: "bg-chart-green" },
  { label: "Others", percent: 14, stroke: "stroke-chart-violet", dot: "bg-chart-violet" },
];
export const breakdownTotal = "2,025";
