import type { FetchArgs } from "@reduxjs/toolkit/query";
import { isCompanion } from "@/lib/app-mode";
import type {
  AuthUser,
  CreateBeneficiaryArgs,
  RefreshTokenData,
  SavedBeneficiary,
  UpdateProfileArgs,
  UserPreferences,
} from "@/types/api/auth";
import type { ApiFailure, ApiSuccess } from "@/types/api/common";
import type { ReferralSummary } from "@/types/api/referrals";
import type {
  AirtimePurchaseRecord,
  BillReceipt,
  BuyCryptoArgs,
  BuyCryptoReceipt,
  BuyGiftCardArgs,
  BuyGiftCardReceipt,
  ConfirmCryptoSellArgs,
  ConfirmCryptoSellReceipt,
  CryptoOrderRecord,
  CryptoRateItem,
  CryptoSellQuote,
  CryptoSellQuoteArgs,
  DataPlanItem,
  GiftCardOrderRecord,
  GiftCardRateItem,
  PayBillArgs,
  SavedPhoneBeneficiary,
  SellGiftCardArgs,
  SellGiftCardReceipt,
} from "@/types/api/services";
import type {
  BankAccountResolution,
  FundWalletArgs,
  FundWalletResult,
  P2pTransferArgs,
  P2pTransferResult,
  TransactionItem,
  UserLookupResult,
  VirtualAccountInfo,
  WalletOverviewStats,
  WalletSummary,
  WithdrawArgs,
  WithdrawResult,
} from "@/types/api/wallet";

/**
 * Single-place stub store for offline frontend development until the backend
 * contract & server are live. Never imported by UI components directly; only
 * invoked by baseApi on FETCH_ERROR when the local backend is unreachable.
 */

let stubAvailableNgn = 204678.33;
const stubBonusNgn = 1250.0;

const stubUser: AuthUser = {
  id: "usr_vivian_01",
  email: "vivian@wallecta.com",
  username: "vivian",
  firstName: "Vivian",
  lastName: "Verem",
  phone: "+2348012345678",
  role: "USER",
  kycTier: 0,
  referralCode: "VIVIAN25",
  location: "Lagos, Nigeria",
  dateOfBirth: "1995-01-12",
  hasTransactionPin: true,
};

const stubBeneficiaries: SavedBeneficiary[] = [
  {
    id: "ben-1",
    type: "PHONE",
    label: "Mum's Airtel",
    identifier: "07084028447",
    provider: "Airtel",
    createdAtLabel: "Aug 14, 2026",
  },
  {
    id: "ben-2",
    type: "BANK",
    label: "Chinedu GTBank",
    identifier: "0123456789",
    provider: "Guaranty Trust Bank (GTBank)",
    bankCode: "058",
    accountName: "CHINEDU OKAFOR",
    createdAtLabel: "Aug 20, 2026",
  },
  {
    id: "ben-3",
    type: "METER",
    label: "Lekki Home Prepaid",
    identifier: "45120987654",
    provider: "IKEDC",
    createdAtLabel: "Aug 22, 2026",
  },
  {
    id: "ben-4",
    type: "P2P",
    label: "Adaeze",
    identifier: "@adaeze",
    provider: "Wallecta",
    createdAtLabel: "Aug 26, 2026",
  },
];

const stubPreferences: UserPreferences = {
  emailAlerts: true,
  pushAlerts: true,
  smsAlerts: false,
  marketingEmails: false,
  language: "en-NG",
  hideBalancesOnDashboard: false,
};

const stubReferralSummary: ReferralSummary = {
  totalReferrals: 12,
  successfulSignups: 8,
  referralsThisWeek: 3,
  signupsThisWeek: 2,
  earnedThisWeek: "320.00",
  activity: [
    {
      id: "ref-1",
      referredUser: "Adaeze Okafor",
      dateLabel: "Dec 11, 2026",
      status: "REWARDED",
      bonusEarned: "84.50",
    },
    {
      id: "ref-2",
      referredUser: "Tunde Bakare",
      dateLabel: "Dec 09, 2026",
      status: "REWARDED",
      bonusEarned: "132.00",
    },
    {
      id: "ref-3",
      referredUser: "Chiamaka Eze",
      dateLabel: "Dec 08, 2026",
      status: "SIGNED_UP",
      bonusEarned: "0.00",
    },
    {
      id: "ref-4",
      referredUser: "Ibrahim Musa",
      dateLabel: "Dec 05, 2026",
      status: "PENDING",
      bonusEarned: "0.00",
    },
    {
      id: "ref-5",
      referredUser: "Funke Adeyemi",
      dateLabel: "Nov 30, 2026",
      status: "REWARDED",
      bonusEarned: "103.50",
    },
  ],
};

const stubDataPlans: DataPlanItem[] = [
  // MTN
  { id: "mtn-1gb-7d", network: "mtn", size: "1GB", validity: "7 Days", priceNgn: "1000.00", recent: true },
  { id: "mtn-2gb-30d", network: "mtn", size: "2GB", validity: "30 Days", priceNgn: "2000.00", recent: true },
  { id: "mtn-500mb-7d", network: "mtn", size: "500MB", validity: "7 Days", priceNgn: "500.00" },
  { id: "mtn-1.5gb-30d", network: "mtn", size: "1.5GB", validity: "30 Days", priceNgn: "1500.00" },
  { id: "mtn-3gb-30d", network: "mtn", size: "3GB", validity: "30 Days", priceNgn: "2500.00" },
  { id: "mtn-5gb-30d", network: "mtn", size: "5GB", validity: "30 Days", priceNgn: "4500.00" },
  { id: "mtn-10gb-30d", network: "mtn", size: "10GB", validity: "30 Days", priceNgn: "8000.00" },
  { id: "mtn-20gb-30d", network: "mtn", size: "20GB", validity: "30 Days", priceNgn: "15000.00" },
  // Airtel
  { id: "airtel-2gb-30d", network: "airtel", size: "2GB", validity: "30 Days", priceNgn: "2000.00", recent: true },
  { id: "airtel-500mb-7d", network: "airtel", size: "500MB", validity: "7 Days", priceNgn: "500.00" },
  { id: "airtel-1gb-7d", network: "airtel", size: "1GB", validity: "7 Days", priceNgn: "1000.00" },
  { id: "airtel-5gb-30d", network: "airtel", size: "5GB", validity: "30 Days", priceNgn: "4500.00" },
  { id: "airtel-10gb-30d", network: "airtel", size: "10GB", validity: "30 Days", priceNgn: "8000.00" },
  // Glo
  { id: "glo-5gb-30d", network: "glo", size: "5GB", validity: "30 Days", priceNgn: "4500.00", recent: true },
  { id: "glo-1gb-7d", network: "glo", size: "1GB", validity: "7 Days", priceNgn: "800.00" },
  { id: "glo-2.5gb-30d", network: "glo", size: "2.5GB", validity: "30 Days", priceNgn: "1800.00" },
  { id: "glo-10gb-30d", network: "glo", size: "10GB", validity: "30 Days", priceNgn: "7500.00" },
  { id: "glo-20gb-30d", network: "glo", size: "20GB", validity: "30 Days", priceNgn: "14000.00" },
  // 9mobile
  { id: "9mobile-10gb-30d", network: "9mobile", size: "10GB", validity: "30 Days", priceNgn: "8000.00", recent: true },
  { id: "9mobile-1gb-7d", network: "9mobile", size: "1GB", validity: "7 Days", priceNgn: "900.00" },
  { id: "9mobile-2gb-30d", network: "9mobile", size: "2GB", validity: "30 Days", priceNgn: "1900.00" },
  { id: "9mobile-5gb-30d", network: "9mobile", size: "5GB", validity: "30 Days", priceNgn: "4200.00" },
  { id: "9mobile-15gb-30d", network: "9mobile", size: "15GB", validity: "30 Days", priceNgn: "11500.00" },
];

const stubSavedNumbers: SavedPhoneBeneficiary[] = [
  { phone: "07084028447", label: "0708 402 8447", network: "airtel" },
  { phone: "07061481502", label: "0706 148 1502", network: "mtn" },
  { phone: "09156239846", label: "0915 623 9846", network: "glo" },
];

const stubAirtimePurchases: AirtimePurchaseRecord[] = [
  { id: "a1", kind: "airtime", date: "Aug 28, 2026 10:24 AM", network: "airtel", phone: "+234 7084028447", amountNgn: "1000.00", status: "SUCCESS" },
  { id: "a2", kind: "airtime", date: "Aug 27, 2026 08:15 AM", network: "mtn", phone: "+234 7061481502", amountNgn: "2000.00", status: "PROCESSING" },
  { id: "a3", kind: "airtime", date: "Aug 26, 2026 11:45 AM", network: "glo", phone: "+234 9156239846", amountNgn: "1000.00", status: "SUCCESS" },
  { id: "a4", kind: "airtime", date: "Aug 25, 2026 04:32 PM", network: "airtel", phone: "+234 7035930491", amountNgn: "5000.00", status: "SUCCESS" },
  { id: "d1", kind: "data", date: "Aug 27, 2026 02:10 PM", network: "mtn", phone: "+234 7061481502", amountNgn: "1000.00", status: "SUCCESS" },
  { id: "d2", kind: "data", date: "Aug 24, 2026 09:05 AM", network: "airtel", phone: "+234 7084028447", amountNgn: "2000.00", status: "SUCCESS" },
  { id: "d3", kind: "data", date: "Aug 22, 2026 06:48 PM", network: "glo", phone: "+234 9156239846", amountNgn: "4500.00", status: "FAILED" },
];

const stubTransactions: TransactionItem[] = [
  {
    id: "tx-1",
    reference: "WLC-GCB-904182",
    title: "Spotify Gift Card",
    category: "GIFTCARD",
    categoryLabel: "Gift Cards",
    detail: "10 USD E-Code",
    amount: "14300.00",
    fee: "0.00",
    direction: "DEBIT",
    status: "SUCCESS",
    createdAt: "2026-08-28T10:24:00Z",
    createdAtLabel: "2 hours ago",
    logo: "/images/dashboard/brands/spotify.png",
    metadata: { Brand: "Spotify US", Denomination: "$10.00", Delivery: "Instant E-Code" },
  },
  {
    id: "tx-2",
    reference: "WLC-CRB-882104",
    title: "BTC Purchase",
    category: "CRYPTO",
    categoryLabel: "Crypto",
    detail: "0.00072 BTC",
    amount: "75000.00",
    fee: "500.00",
    direction: "DEBIT",
    status: "SUCCESS",
    createdAt: "2026-08-28T08:45:00Z",
    createdAtLabel: "4 hours ago",
    logo: "/images/dashboard/brands/bitcoin.png",
    metadata: { Asset: "Bitcoin (BTC)", Network: "Bitcoin", Destination: "bc1q...wlh" },
  },
  {
    id: "tx-3",
    reference: "WLC-VTU-771209",
    title: "MTN Airtime",
    category: "BILLS",
    categoryLabel: "Bills & Airtime",
    detail: "07084028447",
    amount: "2000.00",
    fee: "0.00",
    direction: "DEBIT",
    status: "SUCCESS",
    createdAt: "2026-08-28T07:15:00Z",
    createdAtLabel: "6 hours ago",
    metadata: { Network: "MTN Nigeria", Recipient: "+234 708 402 8447", Product: "VTU Airtime" },
  },
  {
    id: "tx-4",
    reference: "WLC-DEP-664901",
    title: "Wallet Deposit",
    category: "DEPOSIT",
    categoryLabel: "Deposit",
    detail: "Paystack Transfer",
    amount: "120000.00",
    fee: "50.00",
    direction: "CREDIT",
    status: "SUCCESS",
    createdAt: "2026-08-27T18:30:00Z",
    createdAtLabel: "Yesterday",
    metadata: { Channel: "Dedicated Virtual Account", Bank: "Wema Bank", "Net Credit": "₦119,950.00" },
  },
  {
    id: "tx-5",
    reference: "WLC-GCS-553210",
    title: "Amazon Gift Card Sale",
    category: "GIFTCARD",
    categoryLabel: "Gift Cards",
    detail: "50 USD E-Code",
    amount: "76000.00",
    fee: "0.00",
    direction: "CREDIT",
    status: "PROCESSING",
    createdAt: "2026-08-27T15:10:00Z",
    createdAtLabel: "Yesterday",
    logo: "/images/dashboard/brands/amazon.svg",
    metadata: { Brand: "Amazon US", Denomination: "$50.00", Payout: "Platform NGN Wallet" },
  },
  {
    id: "tx-6",
    reference: "WLC-P2P-441890",
    title: "Transfer to @chidi",
    category: "P2P",
    categoryLabel: "P2P Transfer",
    detail: "Chidi Okafor",
    amount: "15500.00",
    fee: "0.00",
    direction: "DEBIT",
    status: "SUCCESS",
    createdAt: "2026-08-27T11:05:00Z",
    createdAtLabel: "Aug 27, 2026",
    metadata: { Recipient: "@chidi (Chidi Okafor)", Note: "Lunch split" },
  },
  {
    id: "tx-7",
    reference: "WLC-WDR-339102",
    title: "Bank Withdrawal",
    category: "WITHDRAWAL",
    categoryLabel: "Withdrawal",
    detail: "GTBank •••• 4821",
    amount: "85000.00",
    fee: "50.00",
    direction: "DEBIT",
    status: "SUCCESS",
    createdAt: "2026-08-26T16:40:00Z",
    createdAtLabel: "Aug 26, 2026",
    metadata: { Bank: "Guaranty Trust Bank", Account: "0123454821", "Account Name": "Vivian Verem" },
  },
  {
    id: "tx-8",
    reference: "WLC-ESM-228450",
    title: "UK Travel eSIM (5GB)",
    category: "ESIM",
    categoryLabel: "Travel eSIM",
    detail: "United Kingdom • 30d",
    amount: "18400.00",
    fee: "0.00",
    direction: "DEBIT",
    status: "SUCCESS",
    createdAt: "2026-08-26T09:20:00Z",
    createdAtLabel: "Aug 26, 2026",
    metadata: { Destination: "United Kingdom", Data: "5 GB / 30 Days", ICCID: "894400001928374" },
  },
  {
    id: "tx-9",
    reference: "WLC-FLT-119384",
    title: "Lagos to Abuja Flight",
    category: "FLIGHT",
    categoryLabel: "Flights",
    detail: "LOS -> ABV • One-way",
    amount: "142500.00",
    fee: "1500.00",
    direction: "DEBIT",
    status: "PENDING",
    createdAt: "2026-08-25T14:12:00Z",
    createdAtLabel: "Aug 25, 2026",
    metadata: { Route: "LOS to ABV", Airline: "Air Peace", Passenger: "Vivian Verem" },
  },
  {
    id: "tx-10",
    reference: "WLC-CRD-098231",
    title: "USD Virtual Card Top-up",
    category: "CARD",
    categoryLabel: "Virtual Card",
    detail: "$25.00 Funded",
    amount: "39750.00",
    fee: "250.00",
    direction: "DEBIT",
    status: "SUCCESS",
    createdAt: "2026-08-25T10:05:00Z",
    createdAtLabel: "Aug 25, 2026",
    metadata: { Card: "USD Virtual •••• 9012", Rate: "₦1,590.00 / $1" },
  },
  {
    id: "tx-11",
    reference: "WLC-VTU-087112",
    title: "IKEDC Prepaid Meter",
    category: "BILLS",
    categoryLabel: "Bills & Airtime",
    detail: "45029182734",
    amount: "25000.00",
    fee: "100.00",
    direction: "DEBIT",
    status: "REFUNDED",
    createdAt: "2026-08-24T19:45:00Z",
    createdAtLabel: "Aug 24, 2026",
    metadata: { Disco: "Ikeja Electric", Meter: "45029182734", Reason: "Vendor timeout, auto-refunded" },
  },
  {
    id: "tx-12",
    reference: "WLC-VTU-076501",
    title: "Glo 5GB Data Plan",
    category: "BILLS",
    categoryLabel: "Bills & Airtime",
    detail: "09156239846",
    amount: "4500.00",
    fee: "0.00",
    direction: "DEBIT",
    status: "FAILED",
    createdAt: "2026-08-24T12:30:00Z",
    createdAtLabel: "Aug 24, 2026",
    metadata: { Network: "Glo Nigeria", Recipient: "+234 915 623 9846", Reason: "Network unavailable" },
  },
  {
    id: "tx-13",
    reference: "WLC-P2P-065400",
    title: "Received from @amaka",
    category: "P2P",
    categoryLabel: "P2P Transfer",
    detail: "Amaka Nwosu",
    amount: "32000.00",
    fee: "0.00",
    direction: "CREDIT",
    status: "SUCCESS",
    createdAt: "2026-08-23T17:15:00Z",
    createdAtLabel: "Aug 23, 2026",
    metadata: { Sender: "@amaka (Amaka Nwosu)", Note: "Flight share" },
  },
  {
    id: "tx-14",
    reference: "WLC-CRS-054321",
    title: "USDT Sell Payout",
    category: "CRYPTO",
    categoryLabel: "Crypto",
    detail: "40.00 USDT",
    amount: "61800.00",
    fee: "0.00",
    direction: "CREDIT",
    status: "SUCCESS",
    createdAt: "2026-08-23T09:50:00Z",
    createdAtLabel: "Aug 23, 2026",
    metadata: { Asset: "USDT (TRC-20)", Rate: "₦1,545.00 / USDT", Payout: "Platform NGN Wallet" },
  },
  {
    id: "tx-15",
    reference: "WLC-DEP-043219",
    title: "Wallet Deposit",
    category: "DEPOSIT",
    categoryLabel: "Deposit",
    detail: "Card Checkout",
    amount: "50000.00",
    fee: "750.00",
    direction: "CREDIT",
    status: "SUCCESS",
    createdAt: "2026-08-22T14:00:00Z",
    createdAtLabel: "Aug 22, 2026",
    metadata: { Channel: "Paystack Card", "Net Credit": "₦49,250.00" },
  },
  {
    id: "tx-16",
    reference: "WLC-WDR-032198",
    title: "Bank Withdrawal",
    category: "WITHDRAWAL",
    categoryLabel: "Withdrawal",
    detail: "Access Bank •••• 1904",
    amount: "45000.00",
    fee: "50.00",
    direction: "DEBIT",
    status: "REFUNDED",
    createdAt: "2026-08-21T11:20:00Z",
    createdAtLabel: "Aug 21, 2026",
    metadata: { Bank: "Access Bank", Account: "0048191904", Reason: "Returned by beneficiary bank" },
  },
];

const stubGiftCardRates: GiftCardRateItem[] = [
  { id: "gc-amazon-us", brandId: "amazon", brandName: "Amazon", country: "United States", userRateNgn: "1520.00", buyRateNgn: "1565.00", denominationsUsd: [25, 50, 100, 200], minUsd: 10, maxUsd: 500, badge: "Top Rate" },
  { id: "gc-apple-us", brandId: "apple", brandName: "Apple", country: "United States", userRateNgn: "1495.00", buyRateNgn: "1545.00", denominationsUsd: [25, 50, 100, 200], minUsd: 10, maxUsd: 500, badge: "Instant" },
  { id: "gc-steam-us", brandId: "steam", brandName: "Steam", country: "United States", userRateNgn: "1460.00", buyRateNgn: "1510.00", denominationsUsd: [20, 50, 100, 200], minUsd: 10, maxUsd: 500 },
  { id: "gc-google-us", brandId: "google-play", brandName: "Google Play", country: "United States", userRateNgn: "1410.00", buyRateNgn: "1460.00", denominationsUsd: [15, 25, 50, 100], minUsd: 10, maxUsd: 300 },
  { id: "gc-sephora-us", brandId: "sephora", brandName: "Sephora", country: "United States", userRateNgn: "1440.00", buyRateNgn: "1490.00", denominationsUsd: [25, 50, 100, 250], minUsd: 25, maxUsd: 500 },
  { id: "gc-razer-us", brandId: "razer-gold", brandName: "Razer Gold", country: "United States", userRateNgn: "1475.00", buyRateNgn: "1525.00", denominationsUsd: [25, 50, 100, 200], minUsd: 10, maxUsd: 500 },
  { id: "gc-nike-us", brandId: "nike", brandName: "Nike", country: "United States", userRateNgn: "1390.00", buyRateNgn: "1445.00", denominationsUsd: [25, 50, 100, 200], minUsd: 25, maxUsd: 500 },
  { id: "gc-xbox-us", brandId: "xbox", brandName: "Xbox", country: "United States", userRateNgn: "1420.00", buyRateNgn: "1470.00", denominationsUsd: [15, 25, 50, 100], minUsd: 10, maxUsd: 300 },
  { id: "gc-amex-us", brandId: "amex", brandName: "American Express", country: "United States", userRateNgn: "1505.00", buyRateNgn: "1560.00", denominationsUsd: [50, 100, 200, 500], minUsd: 25, maxUsd: 500 },
  { id: "gc-spotify-us", brandId: "spotify", brandName: "Spotify", country: "United States", userRateNgn: "1380.00", buyRateNgn: "1430.00", denominationsUsd: [10, 30, 60, 100], minUsd: 10, maxUsd: 200 },
];

const stubGiftCardOrders: GiftCardOrderRecord[] = [
  { id: "gc-ord-1", side: "SELL", brandId: "amazon", brandName: "Amazon", country: "United States", amountUsd: 100, totalNgn: "152000.00", payoutDestination: "WALLET", dateLabel: "Today, 11:20 AM", status: "SUCCESS" },
  { id: "gc-ord-2", side: "BUY", brandId: "apple", brandName: "Apple", country: "United States", amountUsd: 50, totalNgn: "77250.00", dateLabel: "Yesterday", status: "SUCCESS" },
  { id: "gc-ord-3", side: "SELL", brandId: "steam", brandName: "Steam", country: "United States", amountUsd: 25, totalNgn: "36500.00", payoutDestination: "BANK", dateLabel: "Aug 26, 2026", status: "PROCESSING" },
  { id: "gc-ord-4", side: "BUY", brandId: "spotify", brandName: "Spotify", country: "United States", amountUsd: 10, totalNgn: "14300.00", dateLabel: "Aug 24, 2026", status: "SUCCESS" },
];

const stubCryptoRates: CryptoRateItem[] = [
  {
    asset: "USDT",
    name: "Tether",
    networks: ["TRC-20", "BEP-20", "Solana"],
    buyRateNgn: "1585.00",
    sellRateNgn: "1545.00",
    minBuyNgn: 5000,
    maxBuyNgn: 5000000,
    minSellAmount: 5,
    maxSellAmount: 10000,
  },
  {
    asset: "USDC",
    name: "USD Coin",
    networks: ["BEP-20", "Polygon"],
    buyRateNgn: "1585.00",
    sellRateNgn: "1545.00",
    minBuyNgn: 5000,
    maxBuyNgn: 5000000,
    minSellAmount: 5,
    maxSellAmount: 10000,
  },
  {
    asset: "BTC",
    name: "Bitcoin",
    networks: ["Bitcoin"],
    buyRateNgn: "104500000.00",
    sellRateNgn: "101800000.00",
    minBuyNgn: 10000,
    maxBuyNgn: 5000000,
    minSellAmount: 0.0001,
    maxSellAmount: 2,
  },
  {
    asset: "SOL",
    name: "Solana",
    networks: ["Solana"],
    buyRateNgn: "228000.00",
    sellRateNgn: "221500.00",
    minBuyNgn: 5000,
    maxBuyNgn: 5000000,
    minSellAmount: 0.05,
    maxSellAmount: 250,
  },
];

const stubCryptoOrders: CryptoOrderRecord[] = [
  {
    id: "cr-ord-1",
    side: "BUY",
    asset: "USDT",
    network: "TRC-20",
    cryptoAmount: "47.32 USDT",
    amountNgn: "75000.00",
    dateLabel: "Today, 9:45 AM",
    status: "SUCCESS",
  },
  {
    id: "cr-ord-2",
    side: "SELL",
    asset: "BTC",
    network: "Bitcoin",
    cryptoAmount: "0.0012 BTC",
    amountNgn: "122160.00",
    payoutDestination: "WALLET",
    dateLabel: "Yesterday",
    status: "SUCCESS",
  },
  {
    id: "cr-ord-3",
    side: "BUY",
    asset: "SOL",
    network: "Solana",
    cryptoAmount: "0.2193 SOL",
    amountNgn: "50000.00",
    dateLabel: "Aug 26, 2026",
    status: "PROCESSING",
  },
  {
    id: "cr-ord-4",
    side: "SELL",
    asset: "USDC",
    network: "Polygon",
    cryptoAmount: "100.00 USDC",
    amountNgn: "154500.00",
    payoutDestination: "BANK",
    dateLabel: "Aug 24, 2026",
    status: "SUCCESS",
  },
];

const stubSellQuotes = new Map<string, CryptoSellQuote>();

const stubDepositAddresses: Record<CryptoSellQuote["network"], string> = {
  "TRC-20": "TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE",
  "BEP-20": "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
  Polygon: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
  Solana: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
  Bitcoin: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
};

export type StubError = { __stubError: true; status: number; body: ApiFailure };
export type StubResult = ApiSuccess<unknown> | StubError;

function ok<T>(data: T, message = "Success"): ApiSuccess<T> {
  return { success: true, message, data };
}

function fail(status: number, code: string, message: string, field?: string): StubError {
  return {
    __stubError: true,
    status,
    body: {
      success: false,
      message,
      error: {
        code,
        details: field ? [{ field, message }] : undefined,
      },
    },
  };
}

export function resolveApiStub(args: string | FetchArgs): StubResult | null {
  const url = typeof args === "string" ? args : args.url;
  const method = typeof args === "string" ? "GET" : (args.method ?? "GET").toUpperCase();
  const body = typeof args === "string" ? undefined : args.body;

  if (url === "/auth/refresh" && method === "POST") {
    return ok<RefreshTokenData>({ accessToken: "stub-dev-access-token" }, "Session refreshed");
  }
  if (url === "/auth/me" && method === "GET") {
    return ok<AuthUser>({ ...stubUser }, "Profile loaded");
  }
  if (url === "/auth/me" && method === "PATCH") {
    const payload = body as UpdateProfileArgs;
    Object.assign(stubUser, {
      firstName: payload.firstName ?? stubUser.firstName,
      lastName: payload.lastName ?? stubUser.lastName,
      phone: payload.phone ?? stubUser.phone,
      location: payload.location ?? stubUser.location,
      dateOfBirth: payload.dateOfBirth ?? stubUser.dateOfBirth,
    });
    return ok<AuthUser>({ ...stubUser }, "Profile updated successfully");
  }
  if (url === "/auth/logout" && method === "POST") {
    return ok<null>(null, "Signed out");
  }
  if (url === "/auth/change-password" && method === "POST") {
    return ok<null>(null, "Password updated successfully");
  }
  if (url === "/auth/transaction-pin" && method === "POST") {
    stubUser.hasTransactionPin = true;
    return ok<{ hasTransactionPin: boolean }>({ hasTransactionPin: true }, "Transaction PIN updated");
  }
  if (url === "/account" && method === "DELETE") {
    if (stubAvailableNgn > 0) {
      const formatted = `₦${stubAvailableNgn.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
      return fail(
        400,
        "ACTIVE_BALANCE_EXISTS",
        `Your wallet still has an active balance of ${formatted}. Withdraw or spend your funds before deleting your account.`,
      );
    }
    return ok<null>(null, "Your Wallecta account has been permanently deleted");
  }
  if (url === "/users/beneficiaries" && method === "GET") {
    return ok<SavedBeneficiary[]>([...stubBeneficiaries]);
  }
  if (url === "/users/beneficiaries" && method === "POST") {
    const payload = body as CreateBeneficiaryArgs;
    const created: SavedBeneficiary = {
      id: `ben-${Date.now()}`,
      type: payload.type,
      label: payload.label,
      identifier: payload.identifier,
      provider: payload.provider,
      bankCode: payload.bankCode,
      accountName: payload.accountName,
      createdAtLabel: "Just now",
    };
    stubBeneficiaries.unshift(created);
    return ok<SavedBeneficiary>(created, "Beneficiary saved");
  }
  if (url.startsWith("/users/beneficiaries/") && method === "DELETE") {
    const id = url.split("/").pop() ?? "";
    const idx = stubBeneficiaries.findIndex((b) => b.id === id);
    if (idx !== -1) stubBeneficiaries.splice(idx, 1);
    return ok<{ id: string }>({ id }, "Beneficiary removed");
  }
  if (url === "/users/preferences" && method === "GET") {
    return ok<UserPreferences>({ ...stubPreferences });
  }
  if (url === "/users/preferences" && method === "PATCH") {
    Object.assign(stubPreferences, body as Partial<UserPreferences>);
    return ok<UserPreferences>({ ...stubPreferences }, "Preferences saved");
  }
  if (url === "/wallet" && method === "GET") {
    return ok<WalletSummary>({
      availableBalance: stubAvailableNgn.toFixed(2),
      bonusBalance: stubBonusNgn.toFixed(2),
      lockedBalance: "0.00",
      currency: "NGN",
    });
  }
  if (url === "/referrals" && method === "GET") {
    return ok<ReferralSummary>(
      { ...stubReferralSummary, activity: stubReferralSummary.activity.map((item) => ({ ...item })) },
      "Referrals loaded",
    );
  }
  if (url === "/wallet/virtual-account" && method === "GET") {
    return ok<VirtualAccountInfo>({
      bankName: "Wema Bank",
      accountNumber: "8123456789",
      accountName: "Vivian Verem - Wallecta",
      feeNgn: "50.00",
    });
  }
  if (url === "/wallet/fund" && method === "POST") {
    const payload = body as FundWalletArgs;
    const gross = Number(payload.amount);
    const fee = Math.min(gross * 0.015, 2000);
    const net = Math.max(0, gross - fee);
    stubAvailableNgn += net;
    const reference = `WLC-DEP-${Date.now().toString().slice(-6)}`;
    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      reference,
      title: "Wallet Deposit",
      category: "DEPOSIT",
      categoryLabel: "Deposit",
      detail: "Paystack Checkout",
      amount: net.toFixed(2),
      fee: fee.toFixed(2),
      direction: "CREDIT",
      status: "SUCCESS",
      createdAt: new Date().toISOString(),
      createdAtLabel: "Just now",
      metadata: { Channel: "Paystack Checkout", Gross: `₦${gross.toFixed(2)}`, "Net Credit": `₦${net.toFixed(2)}` },
    });
    return ok<FundWalletResult>(
      {
        reference,
        amount: gross.toFixed(2),
        fee: fee.toFixed(2),
        netAmount: net.toFixed(2),
        status: "SUCCESS",
      },
      `₦${net.toLocaleString("en-US", { minimumFractionDigits: 2 })} credited to your wallet`,
    );
  }
  if (url.startsWith("/wallet/resolve-account") && method === "GET") {
    const rawParams =
      typeof args === "string"
        ? {}
        : ((args.params as Record<string, string | undefined> | undefined) ?? {});
    const bankCode = String(rawParams.bankCode ?? "058");
    const accountNumber = String(rawParams.accountNumber ?? "0123456789");
    const bankNames: Record<string, string> = {
      "058": "Guaranty Trust Bank (GTBank)",
      "044": "Access Bank",
      "057": "Zenith Bank",
      "011": "First Bank of Nigeria",
      "033": "United Bank for Africa (UBA)",
      "50211": "Kuda Microfinance Bank",
      "999992": "OPay",
      "50515": "Moniepoint",
    };
    return ok<BankAccountResolution>({
      bankCode,
      bankName: bankNames[bankCode] ?? "Nigerian Bank",
      accountNumber,
      accountName: "VIVIAN VEREM",
    });
  }
  if (url === "/wallet/withdraw" && method === "POST") {
    const payload = body as WithdrawArgs;
    const amountNum = Number(payload.amount);
    const fee = 50;
    stubAvailableNgn = Math.max(0, stubAvailableNgn - (amountNum + fee));
    const isManual = amountNum > 200000;
    const status = isManual ? "PENDING_MANUAL_PAYOUT" : "SUCCESS";
    const reference = `WLC-WDR-${Date.now().toString().slice(-6)}`;
    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      reference,
      title: "Bank Withdrawal",
      category: "WITHDRAWAL",
      categoryLabel: "Withdrawal",
      detail: `Acct •••• ${payload.accountNumber.slice(-4)}`,
      amount: amountNum.toFixed(2),
      fee: fee.toFixed(2),
      direction: "DEBIT",
      status: isManual ? "PROCESSING" : "SUCCESS",
      createdAt: new Date().toISOString(),
      createdAtLabel: "Just now",
      metadata: { Account: payload.accountNumber, "Account Name": "VIVIAN VEREM" },
    });
    return ok<WithdrawResult>(
      { reference, status },
      isManual
        ? "Withdrawal submitted and pending approval"
        : `₦${amountNum.toLocaleString("en-US", { minimumFractionDigits: 2 })} sent to your bank`,
    );
  }
  if (url.startsWith("/users/lookup") && method === "GET") {
    const rawParams =
      typeof args === "string"
        ? {}
        : ((args.params as Record<string, string | undefined> | undefined) ?? {});
    const q = String(rawParams.query ?? "@chidi").replace(/^@/, "");
    const clean = q.split("@")[0] || "chidi";
    const display = clean.charAt(0).toUpperCase() + clean.slice(1);
    return ok<UserLookupResult>({
      username: clean.toLowerCase(),
      fullName: `${display} Okafor`,
    });
  }
  if (url === "/wallet/p2p" && method === "POST") {
    const payload = body as P2pTransferArgs;
    const amountNum = Number(payload.amount);
    stubAvailableNgn = Math.max(0, stubAvailableNgn - amountNum);
    const cleanHandle = payload.recipient.replace(/^@/, "").split("@")[0] || "chidi";
    const fullName = `${cleanHandle.charAt(0).toUpperCase() + cleanHandle.slice(1)} Okafor`;
    const reference = `WLC-P2P-${Date.now().toString().slice(-6)}`;
    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      reference,
      title: `Transfer to @${cleanHandle.toLowerCase()}`,
      category: "P2P",
      categoryLabel: "P2P Transfer",
      detail: fullName,
      amount: amountNum.toFixed(2),
      fee: "0.00",
      direction: "DEBIT",
      status: "SUCCESS",
      createdAt: new Date().toISOString(),
      createdAtLabel: "Just now",
      metadata: {
        Recipient: `@${cleanHandle.toLowerCase()} (${fullName})`,
        ...(payload.note ? { Note: payload.note } : {}),
      },
    });
    return ok<P2pTransferResult>(
      {
        reference,
        recipientUsername: cleanHandle.toLowerCase(),
        recipientName: fullName,
        amount: amountNum.toFixed(2),
        status: "SUCCESS",
      },
      `₦${amountNum.toLocaleString("en-US", { minimumFractionDigits: 2 })} sent to @${cleanHandle.toLowerCase()}`,
    );
  }
  if (url.startsWith("/wallet/overview") && method === "GET") {
    const is30 = url.includes("range=30");
    return ok<WalletOverviewStats>({
      rangeDays: is30 ? 30 : 7,
      deposits: is30 ? "620000.00" : "175000.00",
      depositsChangePercent: is30 ? "28%" : "20%",
      withdrawals: is30 ? "245000.00" : "85000.00",
      withdrawalsChangePercent: is30 ? "15%" : "12%",
      transactionsCount: is30 ? 78 : 24,
      transactionsChangePercent: is30 ? "14%" : "8%",
    });
  }
  if (url.startsWith("/transactions") && method === "GET") {
    const rawParams =
      typeof args === "string"
        ? {}
        : ((args.params as Record<string, string | number | undefined> | undefined) ?? {});
    const queryString = url.includes("?") ? url.split("?")[1] : "";
    const urlParams = new URLSearchParams(queryString);

    const page = Math.max(1, Number(rawParams.page ?? urlParams.get("page") ?? 1) || 1);
    const limit = Math.max(1, Number(rawParams.limit ?? urlParams.get("limit") ?? 20) || 20);
    const category = String(rawParams.category ?? urlParams.get("category") ?? "").trim();
    const status = String(rawParams.status ?? urlParams.get("status") ?? "").trim();
    const search = String(rawParams.search ?? urlParams.get("search") ?? "")
      .trim()
      .toLowerCase();

    const filtered = stubTransactions.filter((tx) => {
      if (isCompanion && tx.category === "CRYPTO") return false;
      if (category && tx.category !== category) return false;
      if (status && tx.status !== status) return false;
      if (search) {
        const haystack = [tx.id, tx.reference ?? "", tx.title, tx.categoryLabel, tx.detail]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const paged = filtered.slice(start, start + limit);

    return {
      success: true,
      message: "Transactions loaded",
      data: paged,
      meta: { page: safePage, limit, total, totalPages },
    };
  }
  if (url.startsWith("/bills/data-plans") && method === "GET") {
    return ok<DataPlanItem[]>(stubDataPlans);
  }
  if (url === "/bills/saved-numbers" && method === "GET") {
    return ok<SavedPhoneBeneficiary[]>(stubSavedNumbers);
  }
  if (url.startsWith("/bills/recent-purchases") && method === "GET") {
    return ok<AirtimePurchaseRecord[]>([...stubAirtimePurchases]);
  }
  if (url === "/bills/pay" && method === "POST") {
    const payload = body as PayBillArgs;
    const plan = payload.planId ? stubDataPlans.find((p) => p.id === payload.planId) : undefined;
    const amountNum = Number(plan?.priceNgn ?? payload.amountNgn ?? 0);
    stubAvailableNgn = Math.max(0, stubAvailableNgn - amountNum);

    const record: AirtimePurchaseRecord = {
      id: `bill-${Date.now()}`,
      kind: payload.kind,
      date: "Just now",
      network: payload.network,
      phone: `+234 ${payload.phone}`,
      amountNgn: amountNum.toFixed(2),
      status: "SUCCESS",
    };
    stubAirtimePurchases.unshift(record);
    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      title: `${payload.network.toUpperCase()} ${payload.kind === "airtime" ? "Airtime" : "Data"}`,
      category: "BILLS",
      categoryLabel: payload.kind === "airtime" ? "Airtime" : "Data",
      detail: payload.phone,
      amount: amountNum.toFixed(2),
      direction: "DEBIT",
      status: "SUCCESS",
      createdAtLabel: "Just now",
    });

    return ok<BillReceipt>(
      {
        reference: `WLC-${Date.now().toString().slice(-6)}`,
        kind: payload.kind,
        network: payload.network,
        phone: payload.phone,
        amountNgn: amountNum.toFixed(2),
        status: "SUCCESS",
        message: `${payload.network.toUpperCase()} ${payload.kind === "airtime" ? "airtime" : "data"} purchase completed`,
      },
      `${payload.network.toUpperCase()} ${payload.kind === "airtime" ? "airtime" : "data"} completed`,
    );
  }
  if (url === "/giftcards/rates" && method === "GET") {
    return ok<GiftCardRateItem[]>(stubGiftCardRates);
  }
  if (url === "/giftcards/orders" && method === "GET") {
    return ok<GiftCardOrderRecord[]>([...stubGiftCardOrders]);
  }
  if (url === "/giftcards/buy" && method === "POST") {
    const payload = body as BuyGiftCardArgs;
    const rateItem = stubGiftCardRates.find((r) => r.brandId === payload.brandId) ?? stubGiftCardRates[0];
    const totalNum = Number(rateItem.buyRateNgn) * payload.amountUsd;
    stubAvailableNgn = Math.max(0, stubAvailableNgn - totalNum);

    const orderId = `gc-buy-${Date.now()}`;
    stubGiftCardOrders.unshift({
      id: orderId,
      side: "BUY",
      brandId: rateItem.brandId,
      brandName: rateItem.brandName,
      country: payload.country,
      amountUsd: payload.amountUsd,
      totalNgn: totalNum.toFixed(2),
      dateLabel: "Just now",
      status: "SUCCESS",
    });
    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      title: `${rateItem.brandName} Gift Card`,
      category: "GIFTCARD",
      categoryLabel: "Gift Cards",
      detail: `${payload.amountUsd} USD`,
      amount: totalNum.toFixed(2),
      direction: "DEBIT",
      status: "SUCCESS",
      createdAtLabel: "Just now",
    });

    return ok<BuyGiftCardReceipt>(
      {
        orderId,
        reference: `GCB-${Date.now().toString().slice(-6)}`,
        brandName: rateItem.brandName,
        amountUsd: payload.amountUsd,
        totalNgn: totalNum.toFixed(2),
        ecode: "WLC9-8842-KMPQ-7710",
        pin: "4918",
        status: "SUCCESS",
      },
      `${rateItem.brandName} $${payload.amountUsd} e-code ready`,
    );
  }
  if (url === "/giftcards/sell" && method === "POST") {
    const payload = body as SellGiftCardArgs;
    const rateItem = stubGiftCardRates.find((r) => r.brandId === payload.brandId) ?? stubGiftCardRates[0];
    const payoutNum = Number(rateItem.userRateNgn) * payload.amountUsd;
    if (payload.payoutDestination === "WALLET") {
      stubAvailableNgn += payoutNum;
    }

    const orderId = `gc-sell-${Date.now()}`;
    const status = payload.payoutDestination === "WALLET" ? "SUCCESS" : "PROCESSING";
    stubGiftCardOrders.unshift({
      id: orderId,
      side: "SELL",
      brandId: rateItem.brandId,
      brandName: rateItem.brandName,
      country: payload.country,
      amountUsd: payload.amountUsd,
      totalNgn: payoutNum.toFixed(2),
      payoutDestination: payload.payoutDestination,
      dateLabel: "Just now",
      status,
    });
    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      title: `${rateItem.brandName} Sale`,
      category: "GIFTCARD",
      categoryLabel: "Gift Cards",
      detail: `${payload.amountUsd} USD`,
      amount: payoutNum.toFixed(2),
      direction: "CREDIT",
      status,
      createdAtLabel: "Just now",
    });

    return ok<SellGiftCardReceipt>(
      {
        orderId,
        reference: `GCS-${Date.now().toString().slice(-6)}`,
        brandName: rateItem.brandName,
        amountUsd: payload.amountUsd,
        payoutNgn: payoutNum.toFixed(2),
        payoutDestination: payload.payoutDestination,
        status,
      },
      payload.payoutDestination === "WALLET"
        ? `₦${payoutNum.toLocaleString("en-US", { minimumFractionDigits: 2 })} credited to your wallet`
        : `Payout of ₦${payoutNum.toLocaleString("en-US", { minimumFractionDigits: 2 })} queued to your bank`,
    );
  }
  if (url === "/crypto/rates" && method === "GET") {
    return ok<CryptoRateItem[]>(stubCryptoRates);
  }
  if (url === "/crypto/orders" && method === "GET") {
    return ok<CryptoOrderRecord[]>([...stubCryptoOrders]);
  }
  if (url === "/crypto/buy" && method === "POST") {
    const payload = body as BuyCryptoArgs;
    const rateItem = stubCryptoRates.find((r) => r.asset === payload.asset) ?? stubCryptoRates[0];
    const amountNum = Number(payload.amountNgn);
    const rateNum = Number(rateItem.buyRateNgn);
    const decimals = payload.asset === "BTC" ? 6 : payload.asset === "SOL" ? 4 : 2;
    const cryptoQty = rateNum > 0 ? (amountNum / rateNum).toFixed(decimals) : "0";
    stubAvailableNgn = Math.max(0, stubAvailableNgn - amountNum);

    const orderId = `cr-buy-${Date.now()}`;
    stubCryptoOrders.unshift({
      id: orderId,
      side: "BUY",
      asset: payload.asset,
      network: payload.network,
      cryptoAmount: `${cryptoQty} ${payload.asset}`,
      amountNgn: amountNum.toFixed(2),
      dateLabel: "Just now",
      status: "PROCESSING",
    });
    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      title: `${payload.asset} Purchase`,
      category: "CRYPTO",
      categoryLabel: "Crypto",
      detail: `${cryptoQty} ${payload.asset}`,
      amount: amountNum.toFixed(2),
      direction: "DEBIT",
      status: "PROCESSING",
      createdAtLabel: "Just now",
    });

    return ok<BuyCryptoReceipt>(
      {
        orderId,
        reference: `CRB-${Date.now().toString().slice(-6)}`,
        asset: payload.asset,
        network: payload.network,
        amountNgn: amountNum.toFixed(2),
        estimatedCryptoAmount: `${cryptoQty} ${payload.asset}`,
        walletAddress: payload.walletAddress,
        status: "PROCESSING",
      },
      `${cryptoQty} ${payload.asset} order submitted to ${payload.network}`,
    );
  }
  if (url === "/crypto/sell/quote" && method === "POST") {
    const payload = body as CryptoSellQuoteArgs;
    const rateItem = stubCryptoRates.find((r) => r.asset === payload.asset) ?? stubCryptoRates[0];
    const qty = Number(payload.cryptoAmount);
    const payoutNum = qty * Number(rateItem.sellRateNgn);
    const ttlSeconds = 20 * 60;
    const expiresAt = new Date(Date.now() + ttlSeconds * 1000).toISOString();
    const quote: CryptoSellQuote = {
      quoteId: `qt-${Date.now()}`,
      asset: payload.asset,
      network: payload.network,
      cryptoAmount: payload.cryptoAmount,
      rateNgn: rateItem.sellRateNgn,
      payoutNgn: payoutNum.toFixed(2),
      expiresAt,
      ttlSeconds,
    };
    stubSellQuotes.set(quote.quoteId, quote);
    return ok<CryptoSellQuote>(quote, "Rate locked for 20 minutes");
  }
  if (url === "/crypto/sell/confirm" && method === "POST") {
    const payload = body as ConfirmCryptoSellArgs;
    const quote =
      stubSellQuotes.get(payload.quoteId) ??
      ({
        quoteId: payload.quoteId,
        asset: "USDT",
        network: "TRC-20",
        cryptoAmount: "50",
        rateNgn: "1545.00",
        payoutNgn: "77250.00",
        expiresAt: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
        ttlSeconds: 1200,
      } satisfies CryptoSellQuote);

    const orderId = `cr-sell-${Date.now()}`;
    stubCryptoOrders.unshift({
      id: orderId,
      side: "SELL",
      asset: quote.asset,
      network: quote.network,
      cryptoAmount: `${quote.cryptoAmount} ${quote.asset}`,
      amountNgn: quote.payoutNgn,
      payoutDestination: payload.payoutDestination,
      dateLabel: "Just now",
      status: "PROCESSING",
    });
    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      title: `${quote.asset} Sale`,
      category: "CRYPTO",
      categoryLabel: "Crypto",
      detail: `${quote.cryptoAmount} ${quote.asset}`,
      amount: quote.payoutNgn,
      direction: "CREDIT",
      status: "PROCESSING",
      createdAtLabel: "Just now",
    });

    return ok<ConfirmCryptoSellReceipt>(
      {
        orderId,
        reference: `CRS-${Date.now().toString().slice(-6)}`,
        asset: quote.asset,
        network: quote.network,
        cryptoAmount: quote.cryptoAmount,
        payoutNgn: quote.payoutNgn,
        payoutDestination: payload.payoutDestination,
        depositAddress: stubDepositAddresses[quote.network],
        expiresAt: quote.expiresAt,
        status: "PROCESSING",
      },
      "One-time deposit address generated",
    );
  }

  return null;
}
