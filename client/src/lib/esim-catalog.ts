import { formatNaira } from "@/lib/money";
import type { EsimDestination, EsimPlan, EsimRegion } from "@/types/api/esim";

export const ESIM_REGION_ORDER: EsimRegion[] = [
  "Africa",
  "Europe",
  "Middle East",
  "North America",
  "Asia",
  "Oceania",
  "South America",
];

type DestinationSeed = {
  id: string;
  code: string;
  name: string;
  region: EsimRegion;
  basePrice: number;
};

const SEEDS: DestinationSeed[] = [
  { id: "gh", code: "GH", name: "Ghana", region: "Africa", basePrice: 7800 },
  { id: "ke", code: "KE", name: "Kenya", region: "Africa", basePrice: 8200 },
  { id: "za", code: "ZA", name: "South Africa", region: "Africa", basePrice: 8000 },
  { id: "eg", code: "EG", name: "Egypt", region: "Africa", basePrice: 8800 },
  { id: "ma", code: "MA", name: "Morocco", region: "Africa", basePrice: 9000 },
  { id: "rw", code: "RW", name: "Rwanda", region: "Africa", basePrice: 8500 },
  { id: "tz", code: "TZ", name: "Tanzania", region: "Africa", basePrice: 8600 },
  { id: "ug", code: "UG", name: "Uganda", region: "Africa", basePrice: 8300 },
  { id: "et", code: "ET", name: "Ethiopia", region: "Africa", basePrice: 9200 },
  { id: "sn", code: "SN", name: "Senegal", region: "Africa", basePrice: 8900 },
  { id: "ci", code: "CI", name: "Côte d'Ivoire", region: "Africa", basePrice: 8800 },
  { id: "zm", code: "ZM", name: "Zambia", region: "Africa", basePrice: 8700 },
  { id: "gb", code: "GB", name: "United Kingdom", region: "Europe", basePrice: 8000 },
  { id: "fr", code: "FR", name: "France", region: "Europe", basePrice: 8100 },
  { id: "de", code: "DE", name: "Germany", region: "Europe", basePrice: 8200 },
  { id: "it", code: "IT", name: "Italy", region: "Europe", basePrice: 8300 },
  { id: "es", code: "ES", name: "Spain", region: "Europe", basePrice: 8200 },
  { id: "nl", code: "NL", name: "Netherlands", region: "Europe", basePrice: 8100 },
  { id: "pt", code: "PT", name: "Portugal", region: "Europe", basePrice: 8400 },
  { id: "ch", code: "CH", name: "Switzerland", region: "Europe", basePrice: 9500 },
  { id: "at", code: "AT", name: "Austria", region: "Europe", basePrice: 8500 },
  { id: "be", code: "BE", name: "Belgium", region: "Europe", basePrice: 8300 },
  { id: "ie", code: "IE", name: "Ireland", region: "Europe", basePrice: 8300 },
  { id: "se", code: "SE", name: "Sweden", region: "Europe", basePrice: 8600 },
  { id: "no", code: "NO", name: "Norway", region: "Europe", basePrice: 9000 },
  { id: "dk", code: "DK", name: "Denmark", region: "Europe", basePrice: 8600 },
  { id: "pl", code: "PL", name: "Poland", region: "Europe", basePrice: 8000 },
  { id: "gr", code: "GR", name: "Greece", region: "Europe", basePrice: 8500 },
  { id: "cz", code: "CZ", name: "Czechia", region: "Europe", basePrice: 8300 },
  { id: "tr", code: "TR", name: "Turkey", region: "Europe", basePrice: 8800 },
  { id: "ae", code: "AE", name: "United Arab Emirates", region: "Middle East", basePrice: 9000 },
  { id: "sa", code: "SA", name: "Saudi Arabia", region: "Middle East", basePrice: 9200 },
  { id: "qa", code: "QA", name: "Qatar", region: "Middle East", basePrice: 9500 },
  { id: "kw", code: "KW", name: "Kuwait", region: "Middle East", basePrice: 9400 },
  { id: "om", code: "OM", name: "Oman", region: "Middle East", basePrice: 9300 },
  { id: "bh", code: "BH", name: "Bahrain", region: "Middle East", basePrice: 9500 },
  { id: "jo", code: "JO", name: "Jordan", region: "Middle East", basePrice: 9000 },
  { id: "il", code: "IL", name: "Israel", region: "Middle East", basePrice: 9600 },
  { id: "us", code: "US", name: "United States", region: "North America", basePrice: 8500 },
  { id: "ca", code: "CA", name: "Canada", region: "North America", basePrice: 9500 },
  { id: "mx", code: "MX", name: "Mexico", region: "North America", basePrice: 8800 },
  { id: "sg", code: "SG", name: "Singapore", region: "Asia", basePrice: 8800 },
  { id: "jp", code: "JP", name: "Japan", region: "Asia", basePrice: 9500 },
  { id: "kr", code: "KR", name: "South Korea", region: "Asia", basePrice: 9200 },
  { id: "cn", code: "CN", name: "China", region: "Asia", basePrice: 9000 },
  { id: "hk", code: "HK", name: "Hong Kong", region: "Asia", basePrice: 8900 },
  { id: "th", code: "TH", name: "Thailand", region: "Asia", basePrice: 8500 },
  { id: "my", code: "MY", name: "Malaysia", region: "Asia", basePrice: 8400 },
  { id: "id", code: "ID", name: "Indonesia", region: "Asia", basePrice: 8500 },
  { id: "in", code: "IN", name: "India", region: "Asia", basePrice: 8200 },
  { id: "ph", code: "PH", name: "Philippines", region: "Asia", basePrice: 8600 },
  { id: "vn", code: "VN", name: "Vietnam", region: "Asia", basePrice: 8400 },
  { id: "lk", code: "LK", name: "Sri Lanka", region: "Asia", basePrice: 8300 },
  { id: "au", code: "AU", name: "Australia", region: "Oceania", basePrice: 9500 },
  { id: "nz", code: "NZ", name: "New Zealand", region: "Oceania", basePrice: 9500 },
  { id: "fj", code: "FJ", name: "Fiji", region: "Oceania", basePrice: 9200 },
  { id: "br", code: "BR", name: "Brazil", region: "South America", basePrice: 9200 },
  { id: "ar", code: "AR", name: "Argentina", region: "South America", basePrice: 9300 },
  { id: "cl", code: "CL", name: "Chile", region: "South America", basePrice: 9400 },
  { id: "co", code: "CO", name: "Colombia", region: "South America", basePrice: 9100 },
  { id: "pe", code: "PE", name: "Peru", region: "South America", basePrice: 9200 },
];

const PRICE_OVERRIDES: Record<string, [number, number, number, number, number]> = {
  us: [8500, 14000, 21500, 36000, 221000],
  gb: [8000, 13500, 20500, 34500, 212000],
  ae: [9000, 15000, 23000, 38000, 232000],
  ca: [9500, 15500, 24000, 39000, 238000],
};

const roundTo500 = (value: number) => Math.round(value / 500) * 500;

export function formatEsimDataLabel(dataGb: number): string {
  const whole = Number.isInteger(dataGb) ? dataGb : Number(dataGb.toFixed(1));
  return `${whole} GB`;
}

function buildPlans(id: string, basePrice: number): EsimPlan[] {
  const override = PRICE_OVERRIDES[id];
  const prices = override ?? [
    basePrice,
    roundTo500(basePrice * 1.65),
    roundTo500(basePrice * 2.53),
    roundTo500(basePrice * 4.24),
    roundTo500(Math.max(basePrice * 28, 215000)),
  ];
  const seeds = [
    { dataGb: 1, validityDays: 7, price: prices[0], popular: false },
    { dataGb: 3, validityDays: 15, price: prices[1], popular: true },
    { dataGb: 5, validityDays: 30, price: prices[2], popular: false },
    { dataGb: 10, validityDays: 30, price: prices[3], popular: false },
    { dataGb: 20, validityDays: 30, price: prices[4], popular: false },
  ];
  return seeds.map((seed) => ({
    id: `${id}-${seed.dataGb}gb-${seed.validityDays}d`,
    dataLabel: formatEsimDataLabel(seed.dataGb),
    dataGb: seed.dataGb,
    validityDays: seed.validityDays,
    priceNgn: seed.price.toFixed(2),
    popular: seed.popular,
  }));
}

export const esimCatalog: EsimDestination[] = SEEDS.map((seed) => ({
  id: seed.id,
  code: seed.code,
  name: seed.name,
  region: seed.region,
  plans: buildPlans(seed.id, seed.basePrice),
}));

export const popularEsimDestinationIds = ["us", "gb", "ae", "ca"] as const;

export const popularEsimDestinations = popularEsimDestinationIds
  .map((id) => esimCatalog.find((destination) => destination.id === id))
  .filter((destination): destination is EsimDestination => Boolean(destination));

export function esimDestinationById(id: string): EsimDestination {
  return esimCatalog.find((destination) => destination.id === id) ?? esimCatalog[0];
}

export function esimDestinationByCode(code: string): EsimDestination | undefined {
  const normalized = code.trim().toLowerCase();
  return esimCatalog.find(
    (destination) =>
      destination.code.toLowerCase() === normalized ||
      destination.id.toLowerCase() === normalized ||
      destination.name.toLowerCase() === normalized,
  );
}

export function searchEsimDestinations(destinations: EsimDestination[], query: string): EsimDestination[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return destinations;
  return destinations.filter((destination) =>
    [destination.name, destination.code, destination.region].join(" ").toLowerCase().includes(needle),
  );
}

export function groupEsimDestinations(
  destinations: EsimDestination[],
): { region: EsimRegion; destinations: EsimDestination[] }[] {
  return ESIM_REGION_ORDER.map((region) => ({
    region,
    destinations: destinations
      .filter((destination) => destination.region === region)
      .sort((a, b) => a.name.localeCompare(b.name)),
  })).filter((group) => group.destinations.length > 0);
}

export function formatEsimDate(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function computeEsimExpiry(purchasedAt: Date, validityDays: number): string {
  return new Date(purchasedAt.getTime() + validityDays * 24 * 60 * 60 * 1000).toISOString();
}

export function computeEsimTopupExpiry(
  currentExpiresAt: string,
  addedDays: number,
  now = new Date(),
): string {
  const existing = new Date(currentExpiresAt);
  const added = new Date(now.getTime() + addedDays * 24 * 60 * 60 * 1000);
  if (!Number.isNaN(existing.getTime()) && existing.getTime() > now.getTime() && existing.getTime() >= added.getTime()) {
    return existing.toISOString();
  }
  return added.toISOString();
}

export function formatEsimPrice(value: string): string {
  return formatNaira(value, { decimals: 0 });
}
