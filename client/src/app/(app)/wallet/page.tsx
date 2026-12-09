import type { Metadata } from "next";
import { BalanceCard } from "@/components/wallet/balance-card";
import { BankAccounts, Intro, Overview, Security, WalletActions } from "@/components/wallet/sections";
import { Transactions } from "@/components/wallet/transactions";

export const metadata: Metadata = { title: "Wallet" };

export default function WalletPage() {
  return (
    <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,636fr)_minmax(0,448fr)] xl:gap-x-[22px]">
      <div className="grid grid-cols-1 min-w-0 gap-3">
        <Intro />
        <WalletActions />
        <BankAccounts />
        <Transactions />
      </div>
      <div className="grid grid-cols-1 min-w-0 gap-6">
        <BalanceCard />
        <Overview />
        <Security />
      </div>
    </div>
  );
}
