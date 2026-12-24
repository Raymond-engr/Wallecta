import type { Status } from "@/components/app/status-badge";

// Sample values from the design; replace with API data.

export type NetworkId = "mtn" | "airtel" | "glo" | "9mobile";

export type Network = {
  id: NetworkId;
  name: string;
  tagline: string;
  logo: string;
  /** Background of the round logo badge (the brand colour behind the artwork). */
  tone: string;
  /** How the logo sits in the badge. Estimated from the Figma offsets, check once the files are in. */
  fit: string;
};

export const networks: Network[] = [
  { id: "mtn", name: "MTN", tagline: "Fast & Reliable", logo: "/images/airtime/networks/mtn.png", tone: "bg-[#ffc403]", fit: "object-cover" },
  { id: "airtel", name: "Airtel", tagline: "Wider Coverage", logo: "/images/airtime/networks/airtel.png", tone: "bg-[#f01b25]", fit: "object-contain p-[6%]" },
  { id: "glo", name: "Glo", tagline: "Affordable Rates", logo: "/images/airtime/networks/glo.png", tone: "bg-brand", fit: "object-cover" },
  { id: "9mobile", name: "9mobile", tagline: "Great Value", logo: "/images/airtime/networks/9mobile.png", tone: "bg-[#132414]", fit: "object-contain p-[19%]" },
];

export const networkById = Object.fromEntries(networks.map((n) => [n.id, n])) as Record<NetworkId, Network>;

/** Quick amounts in naira. */
export const airtimePresets = [100, 200, 500, 1000, 2000, 5000];

export type DataPlan = {
  id: string;
  network: NetworkId;
  size: string;
  validity: string;
  price: string;
  priceNum: number;
  recent?: boolean;
};

/*
 * TODO (Backend Integration):
 * Page 1 of the Data Plan carousel should prioritize the user's most recently purchased plans
 * for the selected network (backfilled up to 4 items with popular plans if < 4 recent).
 * Remaining plans should be ordered thoughtfully by validity period (Daily, Weekly, Monthly)
 * and ascending price within each tier, or sorted by price ascending.
 */
export const dataPlans: DataPlan[] = [
  // MTN
  { id: "mtn-1gb-7d", network: "mtn", size: "1GB", validity: "7 Days", price: "₦1,000", priceNum: 1000, recent: true },
  { id: "mtn-2gb-30d", network: "mtn", size: "2GB", validity: "30 Days", price: "₦2,000", priceNum: 2000, recent: true },
  { id: "mtn-500mb-7d", network: "mtn", size: "500MB", validity: "7 Days", price: "₦500", priceNum: 500 },
  { id: "mtn-1.5gb-30d", network: "mtn", size: "1.5GB", validity: "30 Days", price: "₦1,500", priceNum: 1500 },
  { id: "mtn-3gb-30d", network: "mtn", size: "3GB", validity: "30 Days", price: "₦2,500", priceNum: 2500 },
  { id: "mtn-5gb-30d", network: "mtn", size: "5GB", validity: "30 Days", price: "₦4,500", priceNum: 4500 },
  { id: "mtn-10gb-30d", network: "mtn", size: "10GB", validity: "30 Days", price: "₦8,000", priceNum: 8000 },
  { id: "mtn-20gb-30d", network: "mtn", size: "20GB", validity: "30 Days", price: "₦15,000", priceNum: 15000 },
  // Airtel
  { id: "airtel-2gb-30d", network: "airtel", size: "2GB", validity: "30 Days", price: "₦2,000", priceNum: 2000, recent: true },
  { id: "airtel-500mb-7d", network: "airtel", size: "500MB", validity: "7 Days", price: "₦500", priceNum: 500 },
  { id: "airtel-1gb-7d", network: "airtel", size: "1GB", validity: "7 Days", price: "₦1,000", priceNum: 1000 },
  { id: "airtel-5gb-30d", network: "airtel", size: "5GB", validity: "30 Days", price: "₦4,500", priceNum: 4500 },
  { id: "airtel-10gb-30d", network: "airtel", size: "10GB", validity: "30 Days", price: "₦8,000", priceNum: 8000 },
  // Glo
  { id: "glo-5gb-30d", network: "glo", size: "5GB", validity: "30 Days", price: "₦4,500", priceNum: 4500, recent: true },
  { id: "glo-1gb-7d", network: "glo", size: "1GB", validity: "7 Days", price: "₦800", priceNum: 800 },
  { id: "glo-2.5gb-30d", network: "glo", size: "2.5GB", validity: "30 Days", price: "₦1,800", priceNum: 1800 },
  { id: "glo-10gb-30d", network: "glo", size: "10GB", validity: "30 Days", price: "₦7,500", priceNum: 7500 },
  { id: "glo-20gb-30d", network: "glo", size: "20GB", validity: "30 Days", price: "₦14,000", priceNum: 14000 },
  // 9mobile
  { id: "9mobile-10gb-30d", network: "9mobile", size: "10GB", validity: "30 Days", price: "₦8,000", priceNum: 8000, recent: true },
  { id: "9mobile-1gb-7d", network: "9mobile", size: "1GB", validity: "7 Days", price: "₦900", priceNum: 900 },
  { id: "9mobile-2gb-30d", network: "9mobile", size: "2GB", validity: "30 Days", price: "₦1,900", priceNum: 1900 },
  { id: "9mobile-5gb-30d", network: "9mobile", size: "5GB", validity: "30 Days", price: "₦4,200", priceNum: 4200 },
  { id: "9mobile-15gb-30d", network: "9mobile", size: "15GB", validity: "30 Days", price: "₦11,500", priceNum: 11500 },
];

export type SavedNumber = {
  phone: string;
  label: string;
  network: NetworkId;
};

export const savedNumbers: SavedNumber[] = [
  { phone: "07084028447", label: "0708 402 8447", network: "airtel" },
  { phone: "07061481502", label: "0706 148 1502", network: "mtn" },
  { phone: "09156239846", label: "0915 623 9846", network: "glo" },
];

export const usage = {
  airtimeBalance: "₦12,500",
  lastTopUp: "Last top-up 2 days ago",
  dataBalance: "2.5 GB",
  validUntil: "Valid until: Aug 28, 2026",
  usedGb: 2.5,
  totalGb: 5,
};

export type Purchase = {
  id: string;
  date: string;
  network: NetworkId;
  phone: string;
  amount: string;
  status: Status;
};

export const airtimePurchases: Purchase[] = [
  { id: "a1", date: "Aug 28, 2026 10:24 AM", network: "airtel", phone: "+234 7084028447", amount: "₦1,000.00", status: "Completed" },
  { id: "a2", date: "Aug 27, 2026 08:15 AM", network: "mtn", phone: "+234 7061481502", amount: "₦2,000.00", status: "Processing" },
  { id: "a3", date: "Aug 26, 2026 11:45 AM", network: "glo", phone: "+234 9156239846", amount: "₦1,000.00", status: "Completed" },
  { id: "a4", date: "Aug 25, 2026 04:32 PM", network: "airtel", phone: "+234 7035930491", amount: "₦5,000.00", status: "Completed" },
  { id: "a5", date: "Aug 25, 2026 04:32 PM", network: "airtel", phone: "+234 7035930491", amount: "₦10,000.00", status: "Failed" },
  { id: "a6", date: "Aug 25, 2026 04:32 PM", network: "mtn", phone: "+234 7035930491", amount: "₦15,000.00", status: "Completed" },
];

/** Not in the design (only the airtime tab is drawn). Invented sample rows so the second tab has content. */
export const dataPurchases: Purchase[] = [
  { id: "d1", date: "Aug 27, 2026 02:10 PM", network: "mtn", phone: "+234 7061481502", amount: "₦1,000.00", status: "Completed" },
  { id: "d2", date: "Aug 24, 2026 09:05 AM", network: "airtel", phone: "+234 7084028447", amount: "₦2,000.00", status: "Completed" },
  { id: "d3", date: "Aug 22, 2026 06:48 PM", network: "glo", phone: "+234 9156239846", amount: "₦4,500.00", status: "Failed" },
];
