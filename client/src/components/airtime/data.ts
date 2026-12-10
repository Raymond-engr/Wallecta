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
export const airtimePresets = [100, 200, 500, 1000, 2000];

export type DataPlan = {
  id: string;
  network: NetworkId;
  size: string;
  validity: string;
  /** As shown in the design, e.g. "₦1000". */
  price: string;
};

export const dataPlans: DataPlan[] = [
  { id: "mtn-1gb-7d", network: "mtn", size: "1GB", validity: "7 Days", price: "₦1000" },
  { id: "airtel-2gb-30d", network: "airtel", size: "2GB", validity: "30 Days", price: "₦2000" },
  { id: "glo-5gb-30d", network: "glo", size: "5GB", validity: "30 Days", price: "₦4500" },
  { id: "9mobile-10gb-30d", network: "9mobile", size: "10GB", validity: "30 Days", price: "₦8000" },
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
