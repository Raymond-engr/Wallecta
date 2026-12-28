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
import { cableProviderById, electricityDiscoById } from "@/lib/bill-catalog";
import { formatCardMoney, seedVirtualCards } from "@/lib/cards-catalog";
import { examBoards, MAX_EXAM_PINS } from "@/lib/exam-pins-catalog";
import {
  formatIntlLocalAmount,
  formatIntlRate,
  intlDestinationById,
} from "@/lib/intl-airtime-catalog";
import {
  computeEsimExpiry,
  computeEsimTopupExpiry,
  esimCatalog,
  formatEsimDataLabel,
  formatEsimDate,
} from "@/lib/esim-catalog";
import type {
  EsimActivation,
  EsimDestination,
  EsimOrderRecord,
  EsimPlan,
  EsimPurchaseArgs,
  EsimPurchaseReceipt,
  EsimTopupArgs,
  EsimTopupReceipt,
} from "@/types/api/esim";
import type {
  CardSensitiveDetails,
  FundVirtualCardArgs,
  FundVirtualCardReceipt,
  VirtualCard,
  VirtualCardActivity,
} from "@/types/api/cards";
import {
  buildFlightFares,
  FLIGHT_HOLD_MS,
  FLIGHT_PIN_LENGTH,
  flightAirportMap,
  isInternationalFlightRoute,
  passengerFullName,
  validateFlightPassengers,
  validateFlightSearch,
} from "@/lib/flights-catalog";
import type {
  BookFlightArgs,
  FlightBookingReceipt,
  FlightFare,
  FlightFareLock,
  FlightModificationArgs,
  FlightModificationReceipt,
  FlightRevalidateArgs,
  FlightSearchArgs,
} from "@/types/api/flights";
import type {
  BillHistoryRecord,
  BillVerification,
  BillVerifyArgs,
  BuyExamPinsArgs,
  BuyIntlAirtimeArgs,
  ExamPinReceipt,
  IntlAirtimeReceipt,
  PayUtilityArgs,
  UtilityReceipt,
} from "@/types/api/bills";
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

function cloneVirtualCard(card: VirtualCard): VirtualCard {
  return {
    ...card,
    quickAmounts: [...card.quickAmounts],
    ledger: card.ledger.map((item) => ({ ...item })),
  };
}

const stubVirtualCards: VirtualCard[] = seedVirtualCards.map(cloneVirtualCard);

const stubCardSensitive: Record<string, { number: string; cvv: string }> = {
  usd: { number: "4242 4242 4242 4821", cvv: "314" },
  ngn: { number: "4242 4242 4242 7314", cvv: "927" },
};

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

const stubFlightHolds = new Map<
  string,
  { holdId: string; fare: FlightFare; totalNgn: string; expiresAt: number; used: boolean }
>();

const stubFlightBookings = new Map<string, FlightBookingReceipt>();

function flightSearchArgs(body: unknown): FlightSearchArgs {
  const raw = (body && typeof body === "object" ? body : {}) as Partial<FlightSearchArgs>;
  return {
    from: typeof raw.from === "string" ? raw.from : "",
    to: typeof raw.to === "string" ? raw.to : "",
    departDate: typeof raw.departDate === "string" ? raw.departDate : "",
    returnDate: typeof raw.returnDate === "string" ? raw.returnDate : null,
    passengers: typeof raw.passengers === "number" ? raw.passengers : 0,
    cabin: raw.cabin === "business" ? "business" : "economy",
    trip: raw.trip === "round-trip" ? "round-trip" : "one-way",
  };
}

function makeFlightReference(): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let index = 0; index < 6; index += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `WLT-FL-${suffix}`;
}

const stubDepositAddresses: Record<CryptoSellQuote["network"], string> = {
  "TRC-20": "TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE",
  "BEP-20": "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
  Polygon: "0x71C7656EC7ab88b098defB751B7401B5f6d8976F",
  Solana: "7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU",
  Bitcoin: "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
};

export type StubError = { __stubError: true; status: number; body: ApiFailure };
export type StubResult = ApiSuccess<unknown> | StubError;

const stubBillHistory: BillHistoryRecord[] = [
  {
    id: "bill-hist-1",
    reference: "WLC-ELC-490182",
    service: "electricity",
    title: "EKEDC prepaid",
    subtitle: "•••• 5671 · Dec 15, 2026",
    amountNgn: "10000.00",
    dateLabel: "Dec 15, 2026",
    createdAt: "2026-12-15T09:12:00Z",
    status: "SUCCESS",
    token: "1234-5678-9012-3456-7890",
    details: [
      { label: "Provider", value: "Eko Electricity (EKEDC)" },
      { label: "Meter number", value: "0412 334 5671" },
      { label: "Meter type", value: "Prepaid" },
      { label: "Account name", value: "ADEYEMI OLUWASEUN" },
      { label: "Units", value: "44.4 kWh" },
      { label: "Payment method", value: "NGN Wallet" },
    ],
  },
  {
    id: "bill-hist-1b",
    reference: "WLC-ELC-490103",
    service: "electricity",
    title: "AEDC prepaid",
    subtitle: "•••• 0213 · Nov 22, 2026",
    amountNgn: "5000.00",
    dateLabel: "Nov 22, 2026",
    createdAt: "2026-11-22T11:05:00Z",
    status: "REFUNDED",
    refundReason: "Meter top-up failed · refund returned to wallet",
    retryHref: "/bills/electricity?disco=aedc&meter=03418890213&amount=5000&type=prepaid",
    details: [
      { label: "Provider", value: "Abuja Electricity (AEDC)" },
      { label: "Meter number", value: "0341 889 0213" },
      { label: "Meter type", value: "Prepaid" },
      { label: "Account name", value: "MUSA ABDULLAHI" },
      { label: "Refund", value: "₦5,000.00 returned to your wallet" },
      { label: "Payment method", value: "NGN Wallet" },
    ],
  },
  {
    id: "bill-hist-2",
    reference: "WLC-EXM-771902",
    service: "exam-pins",
    title: "WAEC PIN ×2",
    subtitle: "PIN delivered · Dec 12, 2026",
    amountNgn: "7000.00",
    dateLabel: "Dec 12, 2026",
    createdAt: "2026-12-12T13:40:00Z",
    status: "SUCCESS",
    pins: [
      { pin: "WAE-5829-1140", serial: "SN-882741" },
      { pin: "WAE-5829-1141", serial: "SN-882742" },
    ],
    details: [
      { label: "Board", value: "WAEC" },
      { label: "Quantity", value: "2 PINs" },
      { label: "Unit price", value: "₦3,500" },
      { label: "Payment method", value: "NGN Wallet" },
    ],
  },
  {
    id: "bill-hist-2b",
    reference: "WLC-EXM-771684",
    service: "exam-pins",
    title: "NECO PIN ×1",
    subtitle: "PIN delivered · Dec 01, 2026",
    amountNgn: "1500.00",
    dateLabel: "Dec 01, 2026",
    createdAt: "2026-12-01T10:15:00Z",
    status: "SUCCESS",
    pins: [{ pin: "NEC-4410-2289", serial: "SN-771604" }],
    details: [
      { label: "Board", value: "NECO" },
      { label: "Quantity", value: "1 PIN" },
      { label: "Unit price", value: "₦1,500" },
      { label: "Payment method", value: "NGN Wallet" },
    ],
  },
  {
    id: "bill-hist-2c",
    reference: "WLC-EXM-770311",
    service: "exam-pins",
    title: "NABTEB PIN ×1",
    subtitle: "Nov 22, 2026",
    amountNgn: "1500.00",
    dateLabel: "Nov 22, 2026",
    createdAt: "2026-11-22T08:30:00Z",
    status: "REFUNDED",
    refundReason: "PIN delivery failed · refund returned to wallet",
    retryHref: "/bills/exam-pins?exam=nabteb&qty=1",
    details: [
      { label: "Board", value: "NABTEB" },
      { label: "Quantity", value: "1 PIN" },
      { label: "Unit price", value: "₦1,500" },
      { label: "Refund", value: "₦1,500.00 returned to your wallet" },
      { label: "Payment method", value: "NGN Wallet" },
    ],
  },
  {
    id: "bill-hist-3",
    reference: "WLC-INT-660418",
    service: "intl-airtime",
    title: "Intl airtime · UAE",
    subtitle: "du · Dec 9, 2026",
    amountNgn: "8660.00",
    dateLabel: "Dec 9, 2026",
    createdAt: "2026-12-09T17:05:00Z",
    status: "REFUNDED",
    refundReason: "Number not reachable",
    retryHref: "/bills/international-airtime?retry=bill-hist-3",
    details: [
      { label: "Service", value: "International airtime" },
      { label: "Recipient", value: "UAE · du" },
      { label: "Phone number", value: "+971 50 123 4567" },
      { label: "Recipient gets", value: "AED 20" },
      { label: "Rate", value: "₦433 / AED 1" },
      { label: "Refund", value: "₦8,660.00 returned to your wallet" },
      { label: "Payment method", value: "NGN Wallet" },
    ],
  },
  {
    id: "bill-hist-4",
    reference: "WLC-CBL-884120",
    service: "cable",
    title: "DStv Compact",
    subtitle: "•••• 4756 · Dec 8, 2026",
    amountNgn: "19000.00",
    dateLabel: "Dec 8, 2026",
    createdAt: "2026-12-08T11:20:00Z",
    status: "SUCCESS",
    details: [
      { label: "Provider", value: "DStv" },
      { label: "Package", value: "Compact" },
      { label: "Smartcard", value: "7029384756" },
      { label: "Account name", value: "ADEYEMI OLUWASEUN" },
      { label: "Duration", value: "1 month" },
      { label: "Active until", value: "Jan 8, 2027" },
      { label: "Payment method", value: "NGN Wallet" },
    ],
  },
  {
    id: "bill-hist-5",
    reference: "WLC-CBL-771245",
    service: "cable",
    title: "GOtv Max",
    subtitle: "•••• 2458 · Dec 2, 2026",
    amountNgn: "8500.00",
    dateLabel: "Dec 2, 2026",
    createdAt: "2026-12-02T16:05:00Z",
    status: "SUCCESS",
    details: [
      { label: "Provider", value: "GOtv" },
      { label: "Package", value: "Max" },
      { label: "Smartcard", value: "7030112458" },
      { label: "Account name", value: "VIVIAN VEREM" },
      { label: "Duration", value: "1 month" },
      { label: "Active until", value: "Jan 2, 2027" },
      { label: "Payment method", value: "NGN Wallet" },
    ],
  },
  {
    id: "bill-hist-6",
    reference: "WLC-CBL-660983",
    service: "cable",
    title: "StarTimes Super",
    subtitle: "•••• 7561 · Nov 25, 2026",
    amountNgn: "9000.00",
    dateLabel: "Nov 25, 2026",
    createdAt: "2026-11-25T08:30:00Z",
    status: "REFUNDED",
    refundReason: "Activation failed · refund returned to wallet",
    retryHref: "/bills/cable?provider=startimes&plan=super&customerId=9033847561&months=1",
    details: [
      { label: "Provider", value: "StarTimes" },
      { label: "Package", value: "Super" },
      { label: "Smartcard", value: "9033847561" },
      { label: "Account name", value: "ADEYEMI OLUWASEUN" },
      { label: "Duration", value: "1 month" },
      { label: "Refund", value: "₦9,000.00 returned to your wallet" },
      { label: "Payment method", value: "NGN Wallet" },
    ],
  },
  {
    id: "bill-hist-7",
    reference: "WLC-BET-338104",
    service: "betting",
    title: "Bet9ja wallet",
    subtitle: "•••• 1330 · OKONKWO CHINEDU · Dec 8, 2026",
    amountNgn: "10000.00",
    dateLabel: "Dec 8, 2026",
    createdAt: "2026-12-08T14:15:00Z",
    status: "SUCCESS",
    details: [
      { label: "Platform", value: "Bet9ja" },
      { label: "Betting account", value: "8094 221 330" },
      { label: "Account name", value: "OKONKWO CHINEDU" },
      { label: "Payment method", value: "NGN Wallet" },
    ],
  },
  {
    id: "bill-hist-8",
    reference: "WLC-BET-227451",
    service: "betting",
    title: "SportyBet wallet",
    subtitle: "•••• 5780 · BALOGUN FATIMA · Dec 2, 2026",
    amountNgn: "5000.00",
    dateLabel: "Dec 2, 2026",
    createdAt: "2026-12-02T10:30:00Z",
    status: "SUCCESS",
    details: [
      { label: "Platform", value: "SportyBet" },
      { label: "Betting account", value: "9012 445 780" },
      { label: "Account name", value: "BALOGUN FATIMA" },
      { label: "Payment method", value: "NGN Wallet" },
    ],
  },
  {
    id: "bill-hist-9",
    reference: "WLC-BET-990216",
    service: "betting",
    title: "1xBet wallet",
    subtitle: "•••• 8903 · EZE SOMTOCHUKWU · Nov 27, 2026",
    amountNgn: "2500.00",
    dateLabel: "Nov 27, 2026",
    createdAt: "2026-11-27T19:45:00Z",
    status: "REFUNDED",
    refundReason: "Funding failed · refund returned to wallet",
    retryHref: "/bills/betting?platform=1xbet&customerId=7742118903&amount=2500",
    details: [
      { label: "Platform", value: "1xBet" },
      { label: "Betting account", value: "7742 118 903" },
      { label: "Account name", value: "EZE SOMTOCHUKWU" },
      { label: "Refund", value: "₦2,500.00 returned to your wallet" },
      { label: "Payment method", value: "NGN Wallet" },
    ],
  },
];

const electricityProviderNames: Record<string, string> = {
  ikedc: "Ikeja Electric (IKEDC)",
  ekedc: "Eko Electricity (EKEDC)",
  aedc: "Abuja Electricity (AEDC)",
  phed: "Port Harcourt Electricity (PHED)",
  ibedc: "Ibadan Electricity (IBEDC)",
  kedco: "Kano Electricity (KEDCO)",
};

const bettingProviderNames: Record<string, string> = {
  bet9ja: "Bet9ja",
  sportybet: "SportyBet",
  "1xbet": "1xBet",
  betking: "BetKing",
  "22bet": "22Bet",
  nairabet: "NairaBet",
};

const customerNames = [
  "ADEYEMI OLUWASEUN",
  "VIVIAN VEREM",
  "CHINEDU OKAFOR",
  "FATIMA ABDULLAHI",
  "TUNDE ADEBAYO",
];

const savedCustomerNames: Record<string, string> = {
  "7029384756": "ADEYEMI OLUWASEUN",
  "7030112458": "VIVIAN VEREM",
  "9033847561": "ADEYEMI OLUWASEUN",
  "5520884190": "VIVIAN VEREM",
  "8094221330": "OKONKWO CHINEDU",
  "9012445780": "BALOGUN FATIMA",
  "7742118903": "EZE SOMTOCHUKWU",
  "6620559114": "ADEWALE TOBI",
  "04123345671": "ADEYEMI OLUWASEUN",
  "05231178902": "OKAFOR CHIAMAKA",
  "03418890213": "MUSA ABDULLAHI",
  "07125560918": "EBIOWEI TAMUNO",
};

function buildEsimActivation(code: string, dataGb: number, seed: string): EsimActivation {
  const smdpAddress = "rsp.wallecta.com";
  const dataTag = formatEsimDataLabel(dataGb).replace(/\s+/g, "");
  const activationCode = `WLT-${code}-${dataTag}`;
  const digits = Number.parseInt(seed.replace(/\D/g, "").slice(-12) || "0", 10);
  const iccid = `8925403${String(digits).padStart(12, "0").slice(-12)}`;
  const lpa = `LPA:1$${smdpAddress}$${activationCode}`;
  return {
    iccid,
    lpa,
    smdpAddress,
    activationCode,
    qrCodeUrl: `https://qr.wallecta.com/esim/${code.toLowerCase()}-${dataTag.toLowerCase()}.png`,
    oneTapInstallUrl: `https://esimsetup.apple.com/esim_qrcode_provisioning?carddata=${encodeURIComponent(lpa)}`,
  };
}

function esimOrderdates(expiresAt: string) {
  return {
    expiresAt,
    activeUntilLabel: `Expires ${formatEsimDate(expiresAt)}`,
  };
}

const stubEsimOrders: EsimOrderRecord[] = [
  {
    id: "esim-ord-1",
    reference: "WLC-ESM-604122",
    destinationId: "us",
    destinationCode: "US",
    destinationName: "United States",
    region: "North America",
    planId: "us-3gb-15d",
    dataGb: 3,
    dataLabel: "3 GB",
    validityDays: 15,
    amountNgn: "14000.00",
    balanceAfterNgn: "190678.33",
    status: "SUCCESS",
    email: "vivian@wallecta.com",
    dateLabel: "Nov 30, 2026",
    createdAt: "2026-11-30T09:20:00Z",
    ...esimOrderdates("2026-12-15T09:20:00Z"),
    activation: buildEsimActivation("US", 3, "112233445566"),
  },
  {
    id: "esim-ord-2",
    reference: "WLC-ESM-511804",
    destinationId: "gb",
    destinationCode: "GB",
    destinationName: "United Kingdom",
    region: "Europe",
    planId: "gb-1gb-7d",
    dataGb: 1,
    dataLabel: "1 GB",
    validityDays: 7,
    amountNgn: "8500.00",
    balanceAfterNgn: "187678.33",
    status: "SUCCESS",
    email: "vivian@wallecta.com",
    dateLabel: "Oct 12, 2026",
    createdAt: "2026-10-12T11:05:00Z",
    ...esimOrderdates("2026-10-19T11:05:00Z"),
    activation: buildEsimActivation("GB", 1, "223344556677"),
  },
  {
    id: "esim-ord-3",
    reference: "WLC-ESM-498210",
    destinationId: "ae",
    destinationCode: "AE",
    destinationName: "United Arab Emirates",
    region: "Middle East",
    planId: "ae-5gb-30d",
    dataGb: 5,
    dataLabel: "5 GB",
    validityDays: 30,
    amountNgn: "21500.00",
    status: "REFUNDED",
    email: "vivian@wallecta.com",
    dateLabel: "Oct 3, 2026",
    createdAt: "2026-10-03T16:40:00Z",
    ...esimOrderdates("2026-11-02T16:40:00Z"),
    refundReason: "eSIM issuance failed · refund returned to wallet",
  },
];

function stubEsimDestination(idOrCode: string): EsimDestination | undefined {
  const needle = idOrCode.trim().toLowerCase();
  return esimCatalog.find(
    (destination) => destination.id === needle || destination.code.toLowerCase() === needle,
  );
}

function stubNowLabel(date = new Date()) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function stubShortDate(date = new Date()) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
}

function stubCustomerName(customerId: string) {
  const digits = customerId.replace(/\D/g, "");
  if (savedCustomerNames[digits]) return savedCustomerNames[digits];
  const last = Number(digits.slice(-1)) || 0;
  return customerNames[last % customerNames.length];
}

function stubProviderName(service: BillVerifyArgs["service"], providerId: string) {
  if (service === "cable") return cableProviderById(providerId).name;
  if (service === "electricity") return electricityProviderNames[providerId] ?? "Electricity provider";
  return bettingProviderNames[providerId] ?? "Betting platform";
}

function maskTail(value: string, visible = 4) {
  const digits = value.replace(/\D/g, "");
  return `•••• ${digits.slice(-visible)}`;
}

function generateToken() {
  const groups: string[] = [];
  for (let g = 0; g < 5; g += 1) {
    let group = "";
    for (let i = 0; i < 4; i += 1) group += Math.floor(Math.random() * 10);
    groups.push(group);
  }
  return groups.join("-");
}

function generateExamCode(groups: number) {
  const parts: string[] = [];
  for (let g = 0; g < groups; g += 1) {
    let part = "";
    for (let i = 0; i < 4; i += 1) part += Math.floor(Math.random() * 10);
    parts.push(part);
  }
  return parts.join(" ");
}

function headerValue(args: string | FetchArgs, name: string): string | null {
  if (typeof args === "string") return null;
  const headers = (args as { headers?: unknown }).headers;
  if (!headers) return null;
  const lower = name.toLowerCase();
  if (typeof Headers !== "undefined" && headers instanceof Headers) return headers.get(name);
  if (Array.isArray(headers)) {
    const entry = headers.find((pair) => Array.isArray(pair) && String(pair[0]).toLowerCase() === lower);
    return entry ? String(entry[1]) : null;
  }
  if (typeof headers === "object") {
    const record = headers as Record<string, string>;
    const key = Object.keys(record).find((item) => item.toLowerCase() === lower);
    return key ? record[key] : null;
  }
  return null;
}

function isUtilityPayload(body: unknown): body is PayUtilityArgs {
  if (!body || typeof body !== "object") return false;
  const service = (body as { service?: unknown }).service;
  return service === "electricity" || service === "cable" || service === "betting";
}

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
  if (url === "/bills/verify" && method === "POST") {
    const payload = body as BillVerifyArgs;
    const digits = payload.customerId.replace(/\D/g, "");
    const requiredLength = payload.service === "electricity" ? 11 : 10;
    if (digits.length !== requiredLength) {
      return fail(
        400,
        "INVALID_CUSTOMER_ID",
        payload.service === "electricity"
          ? "Enter a valid 11-digit meter number to verify."
          : "Enter a valid 10-digit number to verify.",
        "customerId",
      );
    }
    if (/^0+$/.test(digits)) {
      return fail(
        404,
        "CUSTOMER_NOT_FOUND",
        "We couldn't find an account with that number. Check it and try again.",
        "customerId",
      );
    }
    const providerName = stubProviderName(payload.service, payload.provider);
    let meta: string | undefined;
    let currentPlanId: string | undefined;
    if (payload.service === "cable") {
      const renews = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
      meta = `Active · renews ${stubShortDate(renews)}`;
      const provider = cableProviderById(payload.provider);
      const knownPlanIds: Record<string, string> = {
        "7029384756": "compact",
        "7030112458": "max",
        "9033847561": "super",
        "5520884190": "entertainment",
      };
      currentPlanId =
        knownPlanIds[digits] ??
        provider.plans.find((plan) => plan.popular)?.id ??
        provider.plans[0]?.id;
    } else if (payload.service === "electricity") {
      const disco = electricityDiscoById(payload.provider);
      meta = `${disco.band} · ${disco.address}`;
    } else {
      meta = payload.provider === "1xbet" ? "Account active · Verified" : "Account active · KYC verified";
    }
    const verification: BillVerification = {
      customerName: stubCustomerName(digits),
      providerName,
      customerId: digits,
      meta,
      currentPlanId,
    };
    return ok<BillVerification>(verification, `${providerName} account verified`);
  }
  if (url === "/bills/history" && method === "GET") {
    return ok<BillHistoryRecord[]>([...stubBillHistory], "Bill history loaded");
  }
  if (url === "/bills/exam-pins" && method === "POST") {
    const payload = body as BuyExamPinsArgs;
    const pin = headerValue(args, "x-transaction-pin");
    if (!pin || !/^\d{4}$/.test(pin)) {
      return fail(400, "INVALID_PIN", "Enter your 4-digit transaction PIN.", "pin");
    }
    if (pin === "0000") {
      return fail(401, "INVALID_PIN", "Incorrect transaction PIN.", "pin");
    }

    const board = examBoards.find((item) => item.id === payload.boardId);
    if (!board) {
      return fail(404, "EXAM_NOT_FOUND", "Choose an exam body to continue.", "boardId");
    }
    const quantity = Number(payload.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_EXAM_PINS) {
      return fail(
        400,
        "INVALID_QUANTITY",
        `Choose between 1 and ${MAX_EXAM_PINS} PINs.`,
        "quantity",
      );
    }

    const unitPrice = Number(board.priceNgn);
    const amountNum = unitPrice * quantity;
    if (amountNum > stubAvailableNgn + 0.005) {
      return fail(
        400,
        "INSUFFICIENT_FUNDS",
        "Your wallet balance is too low for this order. Top up your wallet and try again.",
      );
    }

    stubAvailableNgn = Math.round((stubAvailableNgn - amountNum) * 100) / 100;
    const now = new Date();
    const createdAt = now.toISOString();
    const dateLabel = stubNowLabel(now);
    const reference = `WLC-EXM-${Date.now().toString().slice(-6)}`;
    const amountNgn = amountNum.toFixed(2);
    const unitPriceLabel = `₦${unitPrice.toLocaleString("en-US")}`;
    const pins = Array.from({ length: quantity }, () => ({
      pin: generateExamCode(3),
      serial: generateExamCode(4),
    }));
    const receipt: ExamPinReceipt = {
      reference,
      boardId: board.id,
      boardName: board.name,
      quantity,
      unitPriceNgn: board.priceNgn,
      totalNgn: amountNgn,
      status: "SUCCESS",
      pins,
      dateLabel,
    };

    stubBillHistory.unshift({
      id: `bill-hist-${Date.now()}`,
      reference,
      service: "exam-pins",
      title: `${board.shortName} PIN ×${quantity}`,
      subtitle: `PIN delivered · ${dateLabel}`,
      amountNgn,
      dateLabel,
      createdAt,
      status: "SUCCESS",
      pins,
      details: [
        { label: "Board", value: board.shortName },
        { label: "Quantity", value: `${quantity} ${quantity === 1 ? "PIN" : "PINs"}` },
        { label: "Unit price", value: unitPriceLabel },
        { label: "Payment method", value: "NGN Wallet" },
      ],
    });

    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      reference,
      title: `${board.shortName} Result Checker`,
      category: "BILLS",
      categoryLabel: "Exam PINs",
      detail: `${quantity} ${quantity === 1 ? "PIN" : "PINs"}`,
      amount: amountNgn,
      fee: "0.00",
      direction: "DEBIT",
      status: "SUCCESS",
      createdAt,
      createdAtLabel: "Just now",
    });

    return ok<ExamPinReceipt>(receipt, `${board.shortName} PIN${quantity === 1 ? "" : "s"} ready`);
  }
  if (url === "/bills/international-airtime" && method === "POST") {
    const payload = body as BuyIntlAirtimeArgs;
    const pin = headerValue(args, "x-transaction-pin");
    if (!pin || !/^\d{4}$/.test(pin)) {
      return fail(400, "INVALID_PIN", "Enter your 4-digit transaction PIN.", "pin");
    }
    if (pin === "0000") {
      return fail(401, "INVALID_PIN", "Incorrect transaction PIN.", "pin");
    }

    const destination = intlDestinationById(payload.destinationId);
    if (!destination) {
      return fail(
        404,
        "DESTINATION_NOT_FOUND",
        "Choose a destination country to continue.",
        "destinationId",
      );
    }
    const carrier = destination.carriers.find((item) => item.id === payload.carrierId);
    if (!carrier) {
      return fail(
        404,
        "CARRIER_NOT_FOUND",
        `Choose a ${destination.country} operator to continue.`,
        "carrierId",
      );
    }

    const phone = String(payload.phone ?? "").replace(/\D/g, "");
    if (phone.length < 7 || phone.length > 12) {
      return fail(
        400,
        "INVALID_PHONE",
        "Enter a valid recipient number (7–12 digits).",
        "phone",
      );
    }

    const amountLocal = Number(payload.amountLocal);
    if (!Number.isFinite(amountLocal) || amountLocal < destination.minAmount) {
      return fail(
        400,
        "INVALID_AMOUNT",
        `Enter at least ${formatIntlLocalAmount(destination, destination.minAmount)} of airtime.`,
        "amountLocal",
      );
    }
    if (amountLocal > destination.maxAmount) {
      return fail(
        400,
        "AMOUNT_LIMIT",
        `Maximum ${formatIntlLocalAmount(destination, destination.maxAmount)} per top-up.`,
        "amountLocal",
      );
    }

    const amountNgnNum = Math.round(amountLocal * Number(destination.rateNgnPerUnit) * 100) / 100;
    if (amountNgnNum > stubAvailableNgn + 0.005) {
      return fail(
        400,
        "INSUFFICIENT_FUNDS",
        "Your wallet balance is too low for this top-up. Add funds and try again.",
      );
    }

    stubAvailableNgn = Math.round((stubAvailableNgn - amountNgnNum) * 100) / 100;
    const now = new Date();
    const createdAt = now.toISOString();
    const dateLabel = stubNowLabel(now);
    const reference = `WLC-INT-${Date.now().toString().slice(-6)}`;
    const amountNgn = amountNgnNum.toFixed(2);
    const localLabel = formatIntlLocalAmount(destination, amountLocal);
    const rateLabel = formatIntlRate(destination);
    const formattedPhone = `${destination.dialCode} ${phone}`;
    const receipt: IntlAirtimeReceipt = {
      reference,
      destinationId: destination.id,
      country: destination.country,
      currency: destination.currency,
      carrier: carrier.name,
      phone: formattedPhone,
      amountLocal,
      amountNgn,
      rateNgnPerUnit: destination.rateNgnPerUnit,
      status: "SUCCESS",
      dateLabel,
    };

    stubBillHistory.unshift({
      id: `bill-hist-${Date.now()}`,
      reference,
      service: "intl-airtime",
      title: `Intl airtime · ${destination.country}`,
      subtitle: `${carrier.name} · ${dateLabel}`,
      amountNgn,
      dateLabel,
      createdAt,
      status: "SUCCESS",
      details: [
        { label: "Service", value: "International airtime" },
        { label: "Recipient", value: `${destination.country} · ${carrier.name}` },
        { label: "Phone number", value: formattedPhone },
        { label: "Recipient gets", value: localLabel },
        { label: "Rate", value: rateLabel },
        { label: "Payment method", value: "NGN Wallet" },
      ],
    });

    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      reference,
      title: `Intl airtime · ${destination.country}`,
      category: "BILLS",
      categoryLabel: "International Airtime",
      detail: `${carrier.name} · ${formattedPhone}`,
      amount: amountNgn,
      fee: "0.00",
      direction: "DEBIT",
      status: "SUCCESS",
      createdAt,
      createdAtLabel: "Just now",
    });

    return ok<IntlAirtimeReceipt>(
      receipt,
      `${localLabel} airtime sent to ${formattedPhone}`,
    );
  }
  if (url === "/bills/pay" && method === "POST" && isUtilityPayload(body)) {
    const payload = body;
    const pin = headerValue(args, "x-transaction-pin");
    if (!pin || !/^\d{6}$/.test(pin)) {
      return fail(400, "INVALID_PIN", "Enter your 6-digit transaction PIN.", "pin");
    }
    if (pin === "000000") {
      return fail(401, "INVALID_PIN", "Incorrect transaction PIN.", "pin");
    }

    const amountNum = Number(payload.amountNgn);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      return fail(400, "INVALID_AMOUNT", "Enter an amount greater than ₦0.", "amount");
    }
    if (amountNum > stubAvailableNgn) {
      return fail(
        400,
        "INSUFFICIENT_FUNDS",
        "Your wallet balance is too low for this payment. Add funds and try again.",
      );
    }
    if (payload.service === "betting" && amountNum > 500000) {
      return fail(400, "AMOUNT_LIMIT", "Maximum ₦500,000 per funding.", "amount");
    }
    if (payload.service === "electricity" && amountNum < 500) {
      return fail(400, "INVALID_AMOUNT", "Minimum ₦500 per meter top-up.", "amount");
    }
    if (payload.service === "electricity" && amountNum > 500000) {
      return fail(400, "AMOUNT_LIMIT", "Maximum ₦500,000 per payment.", "amount");
    }

    const customerId = payload.customerId.replace(/\D/g, "");
    const requiredLength = payload.service === "electricity" ? 11 : 10;
    if (customerId.length !== requiredLength) {
      return fail(
        400,
        "INVALID_CUSTOMER_ID",
        payload.service === "electricity"
          ? "Enter a valid 11-digit meter number."
          : "Enter a valid 10-digit number.",
        "customerId",
      );
    }
    if (/^0+$/.test(customerId)) {
      return fail(
        404,
        "CUSTOMER_NOT_FOUND",
        "We couldn't find an account with that number. Check it and try again.",
        "customerId",
      );
    }

    stubAvailableNgn = Math.round((stubAvailableNgn - amountNum) * 100) / 100;
    const now = new Date();
    const dateLabel = stubNowLabel(now);
    const createdAt = now.toISOString();
    const prefix = payload.service === "electricity" ? "ELC" : payload.service === "cable" ? "CBL" : "BET";
    const reference = `WLC-${prefix}-${Date.now().toString().slice(-6)}`;
    const amountNgn = amountNum.toFixed(2);

    let historyTitle = payload.providerName;
    let categoryLabel = "Bills";
    const details: BillHistoryRecord["details"] = [
      { label: "Provider", value: payload.providerName },
    ];
    const receipt: UtilityReceipt = {
      reference,
      service: payload.service,
      provider: payload.provider,
      providerName: payload.providerName,
      customerId,
      customerName: payload.customerName,
      amountNgn,
      status: "SUCCESS",
      message: "",
      dateLabel,
    };

    if (payload.service === "cable") {
      const months = payload.months;
      const activeUntil = new Date(now);
      activeUntil.setMonth(activeUntil.getMonth() + months);
      const watchUntilLabel = stubNowLabel(activeUntil);
      receipt.planName = payload.planName;
      receipt.months = months;
      receipt.watchUntilLabel = watchUntilLabel;
      receipt.message = `${payload.providerName} ${payload.planName} renewed for ${months === 1 ? "1 month" : `${months} months`}`;
      historyTitle = `${payload.providerName} ${payload.planName}`;
      categoryLabel = "TV & Cable";
      details.push(
        { label: "Package", value: payload.planName },
        { label: "Smartcard", value: customerId.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3") },
        { label: "Account name", value: payload.customerName },
        { label: "Duration", value: months === 1 ? "1 month" : `${months} months` },
        { label: "Active until", value: watchUntilLabel },
        { label: "Payment method", value: "NGN Wallet" },
      );
    } else if (payload.service === "electricity") {
      const token = generateToken();
      const disco = electricityDiscoById(payload.provider);
      const units = `${(amountNum / disco.rateNgnPerKwh).toFixed(1)} kWh`;
      receipt.meterType = payload.meterType;
      receipt.token = token;
      receipt.units = units;
      receipt.message = `${payload.providerName} meter topped up successfully`;
      historyTitle = `${payload.providerName} ${payload.meterType}`;
      categoryLabel = "Electricity";
      details.push(
        {
          label: payload.meterType === "postpaid" ? "Account number" : "Meter number",
          value: customerId.replace(/^(\d{4})(\d{3})(\d{4})$/, "$1 $2 $3"),
        },
        { label: "Meter type", value: payload.meterType === "prepaid" ? "Prepaid" : "Postpaid" },
        { label: "Account name", value: payload.customerName },
        { label: "Units", value: units },
      );
    } else {
      receipt.accountName = payload.accountName;
      receipt.message = `${payload.providerName} wallet topped up successfully`;
      historyTitle = `${payload.providerName} top-up`;
      categoryLabel = "Betting";
      details.push(
        { label: "Betting account", value: customerId.replace(/^(\d{4})(\d{3})(\d{3})$/, "$1 $2 $3") },
        { label: "Platform", value: payload.providerName },
        { label: "Account name", value: payload.accountName },
      );
    }

    if (payload.service !== "cable") {
      details.push({ label: "Payment method", value: "NGN Wallet" });
    }

    const historyRecord: BillHistoryRecord = {
      id: `bill-hist-${Date.now()}`,
      reference,
      service: payload.service,
      title: historyTitle,
      subtitle:
        payload.service === "betting"
          ? `${maskTail(customerId)} · ${payload.customerName} · ${dateLabel}`
          : `${maskTail(customerId)} · ${dateLabel}`,
      amountNgn,
      dateLabel,
      createdAt,
      status: "SUCCESS",
      details,
      token: receipt.token,
    };
    stubBillHistory.unshift(historyRecord);

    const transactionTitle =
      payload.service === "cable"
        ? `${payload.providerName} ${payload.planName}`
        : payload.service === "electricity"
          ? `${payload.providerName} ${payload.meterType === "prepaid" ? "Prepaid" : "Postpaid"}`
          : `${payload.providerName} Top-up`;
    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      reference,
      title: transactionTitle,
      category: "BILLS",
      categoryLabel,
      detail: customerId,
      amount: amountNgn,
      fee: "0.00",
      direction: "DEBIT",
      status: "SUCCESS",
      createdAt,
      createdAtLabel: "Just now",
    });

    return ok<UtilityReceipt>(receipt, receipt.message);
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
  if (url === "/esims/destinations" && method === "GET") {
    return ok<EsimDestination[]>(esimCatalog, "Destinations loaded");
  }
  if (url.startsWith("/esims/plans") && method === "GET") {
    const rawParams =
      typeof args === "string"
        ? {}
        : ((args.params as Record<string, string | undefined> | undefined) ?? {});
    const queryString = url.includes("?") ? url.split("?")[1] : "";
    const urlParams = new URLSearchParams(queryString);
    const country = String(rawParams.country ?? urlParams.get("country") ?? "");
    const destination = stubEsimDestination(country);
    if (!destination) {
      return fail(404, "DESTINATION_NOT_FOUND", "We couldn't find that destination.");
    }
    return ok<EsimPlan[]>(destination.plans, "Plans loaded");
  }
  if (url === "/esims/orders" && method === "GET") {
    return ok<EsimOrderRecord[]>(stubEsimOrders.map((order) => ({ ...order })), "eSIM orders loaded");
  }
  if (url === "/esims/purchase" && method === "POST") {
    const payload = body as EsimPurchaseArgs;
    const pin = headerValue(args, "x-transaction-pin");
    if (!pin || !/^\d{4}$/.test(pin)) {
      return fail(400, "INVALID_PIN", "Enter your 4-digit transaction PIN.", "pin");
    }
    if (pin === "0000") {
      return fail(401, "INVALID_PIN", "Incorrect transaction PIN.", "pin");
    }
    const destination = stubEsimDestination(payload.destinationId);
    if (!destination) {
      return fail(404, "DESTINATION_NOT_FOUND", "Choose a destination to continue.", "destinationId");
    }
    const plan = destination.plans.find((item) => item.id === payload.planId);
    if (!plan) {
      return fail(404, "PLAN_NOT_FOUND", "Choose a data plan to continue.", "planId");
    }
    const email = String(payload.email ?? "").trim();
    if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(email) || /[<>]/.test(email)) {
      return fail(400, "INVALID_EMAIL", "Enter a valid email address to receive your eSIM.", "email");
    }
    const amountNum = Number(plan.priceNgn);
    if (amountNum > stubAvailableNgn + 0.005) {
      return fail(
        400,
        "INSUFFICIENT_FUNDS",
        "Your wallet balance is too low for this plan. Top up your wallet and try again.",
      );
    }

    stubAvailableNgn = Math.round((stubAvailableNgn - amountNum) * 100) / 100;
    const now = new Date();
    const createdAt = now.toISOString();
    const dateLabel = stubNowLabel(now);
    const reference = `WLC-ESM-${Date.now().toString().slice(-6)}`;
    const expiresAt = computeEsimExpiry(now, plan.validityDays);
    const amountNgn = amountNum.toFixed(2);
    const orderId = `esim-ord-${Date.now()}`;
    const activation = buildEsimActivation(destination.code, plan.dataGb, String(Date.now()));
    const order: EsimOrderRecord = {
      id: orderId,
      reference,
      destinationId: destination.id,
      destinationCode: destination.code,
      destinationName: destination.name,
      region: destination.region,
      planId: plan.id,
      dataGb: plan.dataGb,
      dataLabel: plan.dataLabel,
      validityDays: plan.validityDays,
      amountNgn,
      balanceAfterNgn: stubAvailableNgn.toFixed(2),
      status: "SUCCESS",
      email,
      dateLabel,
      createdAt,
      ...esimOrderdates(expiresAt),
      activation,
    };
    stubEsimOrders.unshift(order);
    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      reference,
      title: `${destination.name} eSIM`,
      category: "ESIM",
      categoryLabel: "Travel eSIM",
      detail: `${plan.dataLabel} · ${plan.validityDays} days`,
      amount: amountNgn,
      fee: "0.00",
      direction: "DEBIT",
      status: "SUCCESS",
      createdAt,
      createdAtLabel: "Just now",
    });

    return ok<EsimPurchaseReceipt>(
      {
        order,
        activation,
        reference,
        amountNgn,
        balanceAfterNgn: stubAvailableNgn.toFixed(2),
        status: "SUCCESS",
        dateLabel,
      },
      `${destination.name} eSIM ready to install`,
    );
  }
  if (url.startsWith("/esims/orders/") && url.endsWith("/topup") && method === "POST") {
    const orderId = url.split("/")[3] ?? "";
    const payload = body as EsimTopupArgs;
    const pin = headerValue(args, "x-transaction-pin");
    if (!pin || !/^\d{4}$/.test(pin)) {
      return fail(400, "INVALID_PIN", "Enter your 4-digit transaction PIN.", "pin");
    }
    if (pin === "0000") {
      return fail(401, "INVALID_PIN", "Incorrect transaction PIN.", "pin");
    }
    const index = stubEsimOrders.findIndex((order) => order.id === orderId);
    if (index === -1) {
      return fail(404, "ORDER_NOT_FOUND", "We couldn't find that eSIM order.");
    }
    const existing = stubEsimOrders[index];
    if (existing.status === "REFUNDED" || existing.status === "FAILED") {
      return fail(400, "ORDER_NOT_ACTIVE", "This eSIM was refunded and can't be topped up.");
    }
    const destination = stubEsimDestination(existing.destinationId);
    const plan = destination?.plans.find((item) => item.id === payload.planId);
    if (!plan) {
      return fail(404, "PLAN_NOT_FOUND", "Choose a top-up add-on to continue.", "planId");
    }
    const amountNum = Number(plan.priceNgn);
    if (amountNum > stubAvailableNgn + 0.005) {
      return fail(
        400,
        "INSUFFICIENT_FUNDS",
        "Your wallet balance is too low for this add-on. Top up your wallet and try again.",
      );
    }

    stubAvailableNgn = Math.round((stubAvailableNgn - amountNum) * 100) / 100;
    const now = new Date();
    const createdAt = now.toISOString();
    const dateLabel = stubNowLabel(now);
    const reference = `WLC-EST-${Date.now().toString().slice(-6)}`;
    const amountNgn = amountNum.toFixed(2);
    const previousDataGb = existing.dataGb;
    const newDataGb = existing.dataGb + plan.dataGb;
    const newExpiresAt = computeEsimTopupExpiry(existing.expiresAt, plan.validityDays, now);
    const updated: EsimOrderRecord = {
      ...existing,
      dataGb: newDataGb,
      dataLabel: formatEsimDataLabel(newDataGb),
      validityDays: existing.validityDays + plan.validityDays,
      balanceAfterNgn: stubAvailableNgn.toFixed(2),
      ...esimOrderdates(newExpiresAt),
    };
    stubEsimOrders[index] = updated;
    const receipt: EsimTopupReceipt = {
      order: updated,
      reference,
      amountNgn,
      balanceAfterNgn: stubAvailableNgn.toFixed(2),
      status: "SUCCESS",
      dateLabel,
      addedDataLabel: plan.dataLabel,
      addedDataGb: plan.dataGb,
      addedDays: plan.validityDays,
      previousDataGb,
      newDataGb,
      newDataLabel: formatEsimDataLabel(newDataGb),
      newExpiresAt,
      newActiveUntilLabel: updated.activeUntilLabel,
    };
    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      reference,
      title: `${existing.destinationName} eSIM top-up`,
      category: "ESIM",
      categoryLabel: "Travel eSIM",
      detail: `+${plan.dataLabel} · ${plan.validityDays} days`,
      amount: amountNgn,
      fee: "0.00",
      direction: "DEBIT",
      status: "SUCCESS",
      createdAt,
      createdAtLabel: "Just now",
    });

    return ok<EsimTopupReceipt>(receipt, `${existing.destinationName} eSIM topped up`);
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

  if (url === "/cards" && method === "GET") {
    return ok<VirtualCard[]>(stubVirtualCards.map(cloneVirtualCard), "Cards loaded");
  }
  const cardFundMatch = url.match(/^\/cards\/([^/]+)\/fund$/);
  if (cardFundMatch && method === "POST") {
    const cardId = decodeURIComponent(cardFundMatch[1]);
    const card = stubVirtualCards.find((item) => item.id === cardId);
    if (!card) {
      return fail(404, "CARD_NOT_FOUND", "This card could not be found.");
    }
    const pin = headerValue(args, "x-transaction-pin");
    if (!pin || !/^\d{4}$/.test(pin)) {
      return fail(400, "INVALID_PIN", "Enter your 4-digit transaction PIN.", "pin");
    }
    if (pin === "0000") {
      return fail(401, "INVALID_PIN", "Incorrect transaction PIN.", "pin");
    }
    if (card.status === "FROZEN") {
      return fail(409, "CARD_FROZEN", "Unfreeze this card before funding it.", "cardId");
    }
    const payload = body as Partial<FundVirtualCardArgs>;
    const rawAmount = Number(payload.amount);
    if (!Number.isFinite(rawAmount) || rawAmount <= 0) {
      return fail(400, "INVALID_AMOUNT", "Enter an amount to continue.", "amount");
    }
    const amountNum = Math.round(rawAmount * 100) / 100;
    const amountNgnNum = Math.round(amountNum * Number(card.rateNgnPerUnit) * 100) / 100;
    if (amountNgnNum > stubAvailableNgn + 0.005) {
      return fail(
        400,
        "INSUFFICIENT_FUNDS",
        "Your wallet balance is too low for this top-up. Add funds and try again.",
      );
    }

    stubAvailableNgn = Math.round((stubAvailableNgn - amountNgnNum) * 100) / 100;
    card.balance = (Math.round((Number(card.balance) + amountNum) * 100) / 100).toFixed(2);
    const now = new Date();
    const createdAt = now.toISOString();
    const reference = `WLC-CRD-${Date.now().toString().slice(-6)}`;
    const amount = amountNum.toFixed(2);
    const amountNgn = amountNgnNum.toFixed(2);
    const activity: VirtualCardActivity = {
      id: `card-tx-${Date.now()}`,
      merchant: "Wallet top-up",
      meta: "Just now · NGN wallet",
      amount,
      direction: "CREDIT",
      status: "COMPLETED",
    };
    card.ledger.unshift(activity);
    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      reference,
      title: `${card.currency} Virtual Card Top-up`,
      category: "CARD",
      categoryLabel: "Virtual Card",
      detail: `${formatCardMoney(amount, card.currency)} Funded`,
      amount: amountNgn,
      fee: "0.00",
      direction: "DEBIT",
      status: "SUCCESS",
      createdAt,
      createdAtLabel: "Just now",
      metadata: { Card: `${card.name} •••• ${card.last4}`, Rate: card.rateLabel },
    });
    const receipt: FundVirtualCardReceipt = {
      card: cloneVirtualCard(card),
      amount,
      amountNgn,
      walletBalanceNgn: stubAvailableNgn.toFixed(2),
      reference,
      status: "SUCCESS",
    };
    return ok<FundVirtualCardReceipt>(
      receipt,
      `${card.name} funded with ${formatCardMoney(amount, card.currency)}`,
    );
  }
  const cardFreezeMatch = url.match(/^\/cards\/([^/]+)\/freeze$/);
  if (cardFreezeMatch && method === "PATCH") {
    const cardId = decodeURIComponent(cardFreezeMatch[1]);
    const card = stubVirtualCards.find((item) => item.id === cardId);
    if (!card) {
      return fail(404, "CARD_NOT_FOUND", "This card could not be found.");
    }
    const payload = body as { frozen?: unknown };
    if (typeof payload.frozen !== "boolean") {
      return fail(400, "INVALID_REQUEST", "Choose whether to freeze or unfreeze the card.");
    }
    if (payload.frozen) {
      card.status = "FROZEN";
      card.freezeReason = "Frozen by you. Unfreeze anytime.";
    } else {
      card.status = "ACTIVE";
      card.freezeReason = null;
    }
    return ok<VirtualCard>(
      cloneVirtualCard(card),
      payload.frozen ? `${card.name} frozen` : `${card.name} unfrozen`,
    );
  }
  const cardSensitiveMatch = url.match(/^\/cards\/([^/]+)\/sensitive$/);
  if (cardSensitiveMatch && method === "GET") {
    const cardId = decodeURIComponent(cardSensitiveMatch[1]);
    const card = stubVirtualCards.find((item) => item.id === cardId);
    if (!card) {
      return fail(404, "CARD_NOT_FOUND", "This card could not be found.");
    }
    const pin = headerValue(args, "x-transaction-pin");
    if (!pin || !/^\d{4}$/.test(pin)) {
      return fail(400, "INVALID_PIN", "Enter your 4-digit transaction PIN.", "pin");
    }
    if (pin === "0000") {
      return fail(401, "INVALID_PIN", "Incorrect transaction PIN.", "pin");
    }
    const sensitive = stubCardSensitive[card.id];
    if (!sensitive) {
      return fail(404, "CARD_NOT_FOUND", "This card could not be found.");
    }
    const details: CardSensitiveDetails = {
      cardId: card.id,
      number: sensitive.number,
      expiry: card.expiry,
      cvv: sensitive.cvv,
      holder: card.holder,
    };
    return ok<CardSensitiveDetails>(details, "Card details revealed");
  }

  if (url === "/flights/search" && method === "POST") {
    const args = flightSearchArgs(body);
    const validation = validateFlightSearch(args);
    if (!validation.valid) {
      return fail(400, "INVALID_SEARCH", validation.message, validation.field);
    }
    return ok<FlightFare[]>(buildFlightFares(args), "Flights found");
  }

  if (url === "/flights/revalidate" && method === "POST") {
    const raw = (body && typeof body === "object" ? body : {}) as Partial<FlightRevalidateArgs>;
    const args = flightSearchArgs(raw);
    const validation = validateFlightSearch(args);
    if (!validation.valid) {
      return fail(400, "INVALID_SEARCH", validation.message, validation.field);
    }
    const fareId = typeof raw.fareId === "string" ? raw.fareId : "";
    const fare = buildFlightFares(args).find((item) => item.id === fareId);
    if (!fare) {
      return fail(404, "FARE_NOT_FOUND", "This fare is no longer available. Search again.", "fareId");
    }
    const now = Date.now();
    const holdId = `hold-${now}-${Math.random().toString(36).slice(2, 8)}`;
    const expiresAt = now + FLIGHT_HOLD_MS;
    stubFlightHolds.set(holdId, {
      holdId,
      fare,
      totalNgn: fare.totalNgn,
      expiresAt,
      used: false,
    });
    const lock: FlightFareLock = {
      holdId,
      fare,
      totalNgn: fare.totalNgn,
      expiresAt: new Date(expiresAt).toISOString(),
      holdSeconds: Math.round(FLIGHT_HOLD_MS / 1000),
    };
    return ok<FlightFareLock>(lock, "Fare locked for 10 minutes");
  }

  if (url === "/flights/book" && method === "POST") {
    const pin = headerValue(args, "x-transaction-pin");
    if (!pin || !new RegExp(`^\\d{${FLIGHT_PIN_LENGTH}}$`).test(pin)) {
      return fail(400, "INVALID_PIN", `Enter your ${FLIGHT_PIN_LENGTH}-digit transaction PIN.`, "pin");
    }
    if (pin === "0000") {
      return fail(401, "INVALID_PIN", "Incorrect transaction PIN.", "pin");
    }
    const payload = (body && typeof body === "object" ? body : {}) as Partial<BookFlightArgs>;
    const holdId = typeof payload.holdId === "string" ? payload.holdId : "";
    const hold = stubFlightHolds.get(holdId);
    if (!hold || hold.used) {
      return fail(409, "FARE_HOLD_EXPIRED", "The fare hold expired. Search again.", "holdId");
    }
    if (Date.now() > hold.expiresAt) {
      stubFlightHolds.delete(holdId);
      return fail(409, "FARE_HOLD_EXPIRED", "The fare hold expired. Search again.", "holdId");
    }
    if (payload.fareId !== hold.fare.id) {
      return fail(409, "FARE_CHANGED", "The fare changed. Search again and re-check the price.", "fareId");
    }
    const providedPassengers = Array.isArray(payload.passengers) ? payload.passengers : [];
    const passengerCheck = validateFlightPassengers({
      passengers: providedPassengers,
      passengerCount: hold.fare.passengers,
      international: isInternationalFlightRoute(hold.fare.from, hold.fare.to),
      departDate: hold.fare.departDate,
    });
    if (!passengerCheck.valid) {
      const issue = passengerCheck.issues[0];
      return fail(
        400,
        "VALIDATION_ERROR",
        issue?.message ?? "Check the passenger details and try again.",
        issue?.field,
      );
    }
    const total = Number(hold.totalNgn);
    if (total > stubAvailableNgn + 0.005) {
      return fail(
        400,
        "INSUFFICIENT_FUNDS",
        "Your wallet balance is too low for this fare. Add funds and try again.",
      );
    }

    stubAvailableNgn = Math.round((stubAvailableNgn - total) * 100) / 100;
    hold.used = true;
    const now = new Date();
    const createdAt = now.toISOString();
    const reference = makeFlightReference();
    const fare = hold.fare;
    const fromCity = flightAirportMap[fare.from]?.city ?? fare.from;
    const toCity = flightAirportMap[fare.to]?.city ?? fare.to;
    const receipt: FlightBookingReceipt = {
      id: `flt-${Date.now()}`,
      reference,
      status: "CONFIRMED",
      fare,
      passengers: passengerCheck.passengers,
      totalNgn: total.toFixed(2),
      balanceAfterNgn: stubAvailableNgn.toFixed(2),
      bookedAt: createdAt,
    };
    stubFlightBookings.set(receipt.id, receipt);
    stubTransactions.unshift({
      id: `tx-${Date.now()}`,
      reference,
      title: `${fromCity} to ${toCity} Flight`,
      category: "FLIGHT",
      categoryLabel: "Flights",
      detail: `${fare.from} -> ${fare.to} • ${fare.trip === "round-trip" ? "Round trip" : "One-way"}`,
      amount: total.toFixed(2),
      fee: "0.00",
      direction: "DEBIT",
      status: "SUCCESS",
      createdAt,
      createdAtLabel: "Just now",
      metadata: {
        Route: `${fare.from} to ${fare.to}`,
        Airline: fare.airlineName,
        Passenger: passengerCheck.passengers.map(passengerFullName).join(", "),
      },
    });
    return ok<FlightBookingReceipt>(receipt, "Flight booked. Your e-ticket is ready.");
  }

  const flightModificationMatch = url.match(/^\/flights\/([^/]+)\/modification-request$/);
  if (flightModificationMatch && method === "POST") {
    const bookingId = decodeURIComponent(flightModificationMatch[1]);
    const booking = stubFlightBookings.get(bookingId);
    if (!booking) {
      return fail(404, "BOOKING_NOT_FOUND", "We couldn't find that booking.");
    }
    const payload = (body && typeof body === "object" ? body : {}) as Partial<FlightModificationArgs>;
    if (typeof payload.reference === "string" && payload.reference !== booking.reference) {
      return fail(400, "INVALID_REFERENCE", "The booking reference does not match.");
    }
    const receipt: FlightModificationReceipt = {
      requestId: `mod-${Date.now()}`,
      reference: booking.reference,
      status: "RECEIVED",
    };
    return ok<FlightModificationReceipt>(
      receipt,
      `Modification request opened for ${booking.reference}. Support will review it.`,
    );
  }

  return null;
}
