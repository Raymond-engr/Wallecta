import type { Transaction } from "@/components/app/transactions-table";

// Sample values from the design; replace with API data.
const icon = (name: string) => `/images/crypto/coins/${name}.png`;

export type Coin = {
  name: string;
  symbol: string;
  price: string;
  /** 24h change in percent. */
  change: number;
  icon?: string; // the design has no Ripple icon
  marketCap?: string; // only coins in the markets table
};

export const coins: Coin[] = [
  { name: "Bitcoin", symbol: "BTC", price: "$67,432.12", change: 2.4, icon: icon("bitcoin"), marketCap: "$1.32T" },
  { name: "Ethereum", symbol: "ETH", price: "$3245.67", change: 3.1, icon: icon("ethereum"), marketCap: "$390.4B" },
  { name: "Tether", symbol: "USDT", price: "$1.00", change: 0, icon: icon("tether"), marketCap: "$68.7B" },
  { name: "Solana", symbol: "SOL", price: "$142.38", change: 5.2, icon: icon("solana"), marketCap: "$120.5B" },
  { name: "BNB", symbol: "BNB", price: "$586.21", change: 1.8, icon: icon("bnb"), marketCap: "$85.2B" },
  { name: "Ripple", symbol: "XRP", price: "$0.52", change: 2.7 },
];

// Dot colors are estimated from a screenshot of node 36:520.
export const allocation = [
  { name: "Bitcoin", share: "42.5%", dot: "bg-[#f7931a]" },
  { name: "Ethereum", share: "28.3%", dot: "bg-[#6159f5]" },
  { name: "Solana", share: "15.7%", dot: "bg-[#1f2fb4]" },
  { name: "Tether", share: "8.9%", dot: "bg-[#22c3b5]" },
  { name: "Others", share: "4.6%", dot: "bg-[#3b5bdb]" },
];

export const transactions: Transaction[] = [
  { date: "Aug 28, 2026 10:24 AM", type: "Deposit", reference: "DEP-74583921", amount: "+₦50,000.00", status: "Completed" },
  { date: "Aug 27, 2026 08:15 AM", type: "Withdraw", reference: "WTH-28475632", amount: "-₦25,000.00", status: "Processing" },
  { date: "Aug 26, 2026 11:45 AM", type: "Deposit", reference: "DEP-63920174", amount: "+₦100,000.00", status: "Completed" },
  { date: "Aug 25, 2026 04:32 PM", type: "Withdraw", reference: "WTH-19384756", amount: "-₦15,000.00", status: "Completed" },
];
