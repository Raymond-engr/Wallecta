import Image from "next/image";
import {
  ArrowRight, ArrowUp, Check, ChevronDown, ChevronRight, Download, EllipsisVertical,
  History, Landmark, Plus, Upload,
} from "lucide-react";
import { card } from "@/lib/styles";

// Re-exported for older imports; new code imports `card` from "@/lib/styles".
export { card };

export function Intro() {
  return (
    <header className={`${card} min-h-[152px] px-5 py-3.5 text-navy sm:px-[37px]`}>
      <p className="font-menu text-xs font-medium">Wallet</p>
      <h1 className="text-4xl font-bold sm:text-5xl sm:leading-[48px]">Your Wallet</h1>
      <p className="max-w-[300px] font-menu text-xs font-medium leading-[18px]">
        Manage your funds, make deposits, withdraw your earnings, and keep track of your wallet activity - all in one place.
      </p>
    </header>
  );
}

const actions = [
  { title: "Deposit", text: "Add funds to your wallet", icon: Download },
  { title: "Withdraw", text: "Send funds to your bank", icon: Upload },
  { title: "Bank Accounts", text: "Manage linked banks", icon: Landmark },
  { title: "Wallet History", text: "View all transactions", icon: History },
];

export function WalletActions() {
  return (
    <section className={`${card} min-h-[240px] px-[21px] py-4`}>
      <h2 className="text-xs font-semibold text-navy">Wallet Actions</h2>
      <p className="text-[10px] text-navy">Quick access to your wallet services</p>
      <ul className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        {actions.map(({ title, text, icon: Icon }) => (
          <li key={title}>
            <button type="button" className="h-40 w-full rounded-card border border-lavender/50 bg-surface px-[13px] py-3 text-left">
              <span className="flex items-center justify-between text-brand">
                <span className="grid size-14 place-items-center rounded-full bg-lavender/25">
                  <Icon className="size-5" aria-hidden />
                </span>
                <ChevronRight className="size-6" aria-hidden />
              </span>
              <span className="mt-2 block text-xs font-semibold text-navy">{title}</span>
              <span className="block max-w-[100px] text-[10px] md:max-w-none">{text}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function BankAccounts() {
  return (
    <section className={`${card} min-h-[142px] px-3.5 py-2`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold">Linked Bank Accounts</h2>
          <p className="text-[10px] text-navy">Manage your connected bank accounts for faster transactions.</p>
        </div>
        <button type="button" className="text-[10px] text-brand">+ Add Bank Account</button>
      </div>
      <div className="mt-2 grid gap-[9px] sm:grid-cols-2">
        <div className="flex min-h-[78px] items-center gap-3.5 rounded-lg border-[0.5px] border-brand px-2">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#0e0eb0] to-navy text-white">
            <Landmark className="size-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold">First Bank of Nigeria</p>
            <p className="text-[10px]">****4567</p>
            <span className="inline-flex items-center gap-1 rounded-full bg-success/20 px-1.5 text-[8px] leading-[14px] text-success">
              <Check className="size-2.5" aria-hidden /> Verified
            </span>
          </div>
          <span className="self-start rounded-full bg-brand/20 px-2 text-[8px] leading-[14px] text-brand mt-4">Primary</span>
          <button type="button" aria-label="Account options" className="mt-4 self-start"><EllipsisVertical className="size-3" /></button>
        </div>
        <button type="button" className="flex min-h-[78px] items-center gap-3 rounded-lg border border-dashed border-brand/40 px-3 text-left text-[10px] text-navy">
          <span className="grid size-8 place-items-center rounded-full bg-lavender/40 text-brand"><Plus className="size-5" aria-hidden /></span>
          <span>Link Another Bank<br />Add a new bank account</span>
        </button>
      </div>
    </section>
  );
}

const stats = [
  ["Total Deposits", "₦450,000", "20%"],
  ["Total Withdrawals", "₦230,000", "12%"],
  ["Total Transactions", "24", "8%"],
];
const line = "M0 68 C14 40 24 40 36 62 S66 70 82 56 S108 62 124 72 S146 46 162 54 S186 60 204 42 S236 52 254 38 S276 6 296 16 S322 22 336 8 S368 34 403 4";

export function Overview() {
  return (
    <section className={`${card} min-h-[320px] bg-surface px-4 py-4 text-navy sm:px-[26px]`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[22px] font-semibold">Wallet Overview</h2>
        <span className="flex items-center gap-1 text-[10px] text-navy/40">Last 7 Days <ChevronDown className="size-3" aria-hidden /></span>
      </div>
      {/* Placeholder curve until balance history comes from the API */}
      <div className="relative mt-5 h-[118px] border-b border-navy/10">
        <svg viewBox="0 0 403 118" preserveAspectRatio="none" className="size-full text-brand" role="img" aria-label="Balance trend, ₦250,450.00 on Aug 27">
          <path d={`${line} V118 H0 Z`} fill="currentColor" opacity="0.12" />
          <path d={line} fill="none" stroke="currentColor" />
        </svg>
        <p aria-hidden className="absolute left-1/2 top-0 -translate-x-1/2 rounded-md bg-lavender/40 px-3 py-1 text-[7px]">
          <span className="block font-amount text-[10px] font-bold">₦250,450.00</span>Aug 27
        </p>
      </div>
      <dl className="mt-5 grid grid-cols-3 divide-x divide-navy/10">
        {stats.map(([label, value, change]) => (
          <div key={label} className="px-2 first:pl-0">
            <dt className="text-xs font-semibold text-navy/50">{label}</dt>
            <dd className="mt-2 font-amount text-lg font-bold">{value}</dd>
            <dd className="mt-2 flex items-center gap-0.5 text-xs text-success"><ArrowUp className="size-3" aria-label="Up" />{change}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function Security() {
  return (
    <section className={`${card} relative bg-surface px-4 py-4 text-navy`}>
      <Image src="/images/wallet/shield.png" alt="" width={146} height={219} className="pointer-events-none absolute -top-3 right-0 hidden sm:block" />
      <h2 className="text-base font-semibold">Your Funds are Secure</h2>
      <p className="mt-5 max-w-[268px] text-xs">
        Your wallet is protected with industry-standard security measures. Complete your KYC verification to unlock higher limits and additional features.
      </p>
      <button type="button" className="mt-4 flex h-8 w-[148px] items-center justify-center gap-3 rounded-lg bg-brand text-xs font-semibold text-white">
        Complete KYC <ArrowRight className="size-3" aria-hidden />
      </button>
      <ul className="relative mt-2.5 space-y-3 rounded-xl bg-white p-3 text-xs">
        {["Bank-level security", "Two-factor authentication", "KYC verification required for higher limits"].map((t) => (
          <li key={t} className="flex items-center gap-3">
            <span className="grid size-[17px] shrink-0 place-items-center rounded-full bg-brand text-white"><Check className="size-3" aria-hidden /></span>
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}
