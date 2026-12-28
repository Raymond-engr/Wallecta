import type { Money } from "@/types/api/common";
import type { VirtualCard, VirtualCardCurrency } from "@/types/api/cards";

export function cardCurrencySymbol(currency: VirtualCardCurrency): string {
  return currency === "USD" ? "$" : "₦";
}

export function formatCardMoney(
  value: Money | number,
  currency: VirtualCardCurrency,
  { decimals = 2 }: { decimals?: number } = {},
): string {
  const raw = typeof value === "number" ? value.toFixed(decimals) : value.trim();
  const negative = raw.startsWith("-");
  const unsigned = negative ? raw.slice(1) : raw;
  const [intPart = "0", fracPart = ""] = unsigned.split(".");
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const symbol = cardCurrencySymbol(currency);

  if (decimals === 0) {
    return `${negative ? "-" : ""}${symbol}${grouped}`;
  }
  const frac = (fracPart + "0".repeat(decimals)).slice(0, decimals);
  return `${negative ? "-" : ""}${symbol}${grouped}.${frac}`;
}

export const seedVirtualCards: VirtualCard[] = [
  {
    id: "usd",
    name: "USD Virtual Card",
    currency: "USD",
    balance: "126.40",
    last4: "4821",
    expiry: "09/29",
    holder: "VIVIAN VEREM",
    status: "ACTIVE",
    freezeReason: null,
    rateLabel: "₦1,590 / $1",
    rateNgnPerUnit: "1590.00",
    quickAmounts: ["10.00", "20.00", "50.00", "100.00"],
    ledger: [
      { id: "usd-1", merchant: "OpenAI", meta: "Aug 29, 2026 · Online", amount: "20.00", direction: "DEBIT", status: "COMPLETED" },
      { id: "usd-2", merchant: "Notion Labs", meta: "Aug 27, 2026 · Online", amount: "12.00", direction: "DEBIT", status: "COMPLETED" },
      { id: "usd-3", merchant: "Wallet top-up", meta: "Aug 25, 2026 · NGN wallet", amount: "50.00", direction: "CREDIT", status: "COMPLETED" },
      { id: "usd-4", merchant: "Spotify", meta: "Aug 23, 2026 · Online", amount: "10.99", direction: "DEBIT", status: "COMPLETED" },
    ],
  },
  {
    id: "ngn",
    name: "NGN Virtual Card",
    currency: "NGN",
    balance: "45000.00",
    last4: "7314",
    expiry: "03/28",
    holder: "VIVIAN VEREM",
    status: "FROZEN",
    freezeReason: "Frozen after 3 declined payments caused by low balance.",
    rateLabel: "1:1",
    rateNgnPerUnit: "1.00",
    quickAmounts: ["5000.00", "10000.00", "25000.00", "50000.00"],
    ledger: [
      { id: "ngn-1", merchant: "Jumia", meta: "Aug 30, 2026 · Online", amount: "18500.00", direction: "DEBIT", status: "COMPLETED" },
      { id: "ngn-2", merchant: "Uber", meta: "Aug 28, 2026 · Online", amount: "4200.00", direction: "DEBIT", status: "COMPLETED" },
      { id: "ngn-3", merchant: "Wallet top-up", meta: "Aug 25, 2026 · NGN wallet", amount: "25000.00", direction: "CREDIT", status: "COMPLETED" },
      { id: "ngn-4", merchant: "Netflix", meta: "Aug 23, 2026 · Online", amount: "5000.00", direction: "DEBIT", status: "DECLINED" },
      { id: "ngn-5", merchant: "Showmax", meta: "Aug 22, 2026 · Online", amount: "3500.00", direction: "DEBIT", status: "DECLINED" },
      { id: "ngn-6", merchant: "Bolt", meta: "Aug 21, 2026 · Online", amount: "2800.00", direction: "DEBIT", status: "DECLINED" },
    ],
  },
];
