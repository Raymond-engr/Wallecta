import type { IntlDestination } from "@/types/api/bills";
import { formatNaira } from "@/lib/money";

export const INTL_PIN_LENGTH = 4;

const LOCAL_SYMBOLS: Record<string, string> = {
  USD: "$",
  GBP: "£",
  CAD: "C$",
  AED: "AED ",
};

export const intlAirtimeDestinations: IntlDestination[] = [
  {
    id: "us",
    country: "United States",
    flag: "🇺🇸",
    mark: "US",
    gradientClass: "bg-gradient-to-br from-[#3b5bdb] to-[#1b2a7a]",
    currency: "USD",
    dialCode: "+1",
    rateNgnPerUnit: "1590.00",
    minAmount: 1,
    maxAmount: 1000,
    quickAmounts: [5, 10, 20, 50],
    placeholder: "(415) 555-0132",
    samplePhone: "4155550132",
    carriers: [
      { id: "att", name: "AT&T" },
      { id: "t-mobile", name: "T-Mobile" },
      { id: "verizon", name: "Verizon" },
    ],
  },
  {
    id: "uk",
    country: "United Kingdom",
    flag: "🇬🇧",
    mark: "UK",
    gradientClass: "bg-gradient-to-br from-[#3341c9] to-[#141c7a]",
    currency: "GBP",
    dialCode: "+44",
    rateNgnPerUnit: "2010.00",
    minAmount: 1,
    maxAmount: 1000,
    quickAmounts: [5, 10, 20, 50],
    placeholder: "7700 900123",
    carriers: [
      { id: "ee", name: "EE" },
      { id: "o2", name: "O2" },
      { id: "vodafone-uk", name: "Vodafone" },
    ],
  },
  {
    id: "ca",
    country: "Canada",
    flag: "🇨🇦",
    mark: "CA",
    gradientClass: "bg-gradient-to-br from-[#e5383b] to-[#9d0208]",
    currency: "CAD",
    dialCode: "+1",
    rateNgnPerUnit: "1165.00",
    minAmount: 1,
    maxAmount: 1000,
    quickAmounts: [10, 25, 50, 100],
    placeholder: "(416) 555-0198",
    carriers: [
      { id: "rogers", name: "Rogers" },
      { id: "bell", name: "Bell" },
      { id: "telus", name: "Telus" },
    ],
  },
  {
    id: "ae",
    country: "UAE",
    flag: "🇦🇪",
    mark: "AE",
    gradientClass: "bg-gradient-to-br from-[#10a86a] to-[#076b45]",
    currency: "AED",
    dialCode: "+971",
    rateNgnPerUnit: "433.00",
    minAmount: 1,
    maxAmount: 1000,
    quickAmounts: [20, 50, 100, 200],
    placeholder: "50 123 4567",
    carriers: [
      { id: "etisalat", name: "Etisalat" },
      { id: "du", name: "du" },
    ],
  },
];

export const intlAirtimeDestinationsById = new Map(
  intlAirtimeDestinations.map((destination) => [destination.id, destination]),
);

export function intlDestinationById(id: string | undefined): IntlDestination | undefined {
  return id ? intlAirtimeDestinationsById.get(id) : undefined;
}

export function intlCarrierById(destination: IntlDestination, id: string) {
  return destination.carriers.find((carrier) => carrier.id === id);
}

export function intlLocalSymbol(destination: IntlDestination): string {
  return LOCAL_SYMBOLS[destination.currency] ?? `${destination.currency} `;
}

export function formatIntlLocalAmount(destination: IntlDestination, amount: number): string {
  return `${intlLocalSymbol(destination)}${new Intl.NumberFormat("en-US").format(amount)}`;
}

export function formatIntlRate(destination: IntlDestination): string {
  return `${formatNaira(destination.rateNgnPerUnit, { decimals: 0 })} / ${formatIntlLocalAmount(
    destination,
    1,
  )}`;
}

export function defaultIntlAmount(destination: IntlDestination): number {
  return destination.quickAmounts.includes(10) ? 10 : destination.quickAmounts[0] ?? 1;
}

export function groupIntlPhone(value: string): string {
  if (value.length === 10) return value.replace(/(\d{3})(\d{3})(\d{4})/, "$1 $2 $3");
  if (value.length === 9) return value.replace(/(\d{2})(\d{3})(\d{4})/, "$1 $2 $3");
  if (value.length === 11) return value.replace(/(\d{4})(\d{3})(\d{4})/, "$1 $2 $3");
  if (value.length === 12) return value.replace(/(\d{3})(\d{3})(\d{3})(\d{3})/, "$1 $2 $3 $4");
  return value;
}
