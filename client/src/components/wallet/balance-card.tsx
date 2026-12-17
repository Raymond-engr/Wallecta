"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight, Download, Eye, EyeOff, Upload } from "lucide-react";
import { formatNaira } from "@/lib/money";
import { useGetWalletQuery } from "@/store/api/walletApi";

export function BalanceCard({ showBonus = false }: { showBonus?: boolean }) {
  const [hidden, setHidden] = useState(false);
  const { data, isLoading } = useGetWalletQuery();

  const available = data?.data.availableBalance;
  const bonus = data?.data.bonusBalance;
  const formattedBalance = available ? formatNaira(available) : "₦204,678.33";
  const formattedBonus = bonus ? formatNaira(bonus) : "₦0.00";
  const money = (v: string) => (hidden ? "₦••••••" : v);
  const Icon = hidden ? EyeOff : Eye;

  return (
    <section
      aria-labelledby="balance"
      className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-brand via-brand to-brand-hover p-5 text-white shadow-[0_12px_28px_rgba(47,47,228,0.25)] sm:px-7 sm:py-6"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 id="balance" className="text-xs font-medium text-white/85 sm:text-sm">
            Total Balance
          </h2>
          <button
            type="button"
            onClick={() => setHidden(!hidden)}
            aria-pressed={hidden}
            aria-label={hidden ? "Show balance" : "Hide balance"}
            className="grid size-6 place-items-center rounded-full bg-white/15 transition-colors hover:bg-white/25"
          >
            <Icon className="size-3.5" aria-hidden />
          </button>
        </div>

        <Link
          href="/transactions"
          className="inline-flex items-center gap-0.5 rounded-full bg-white/12 px-2.5 py-1 text-[11px] font-semibold text-white/95 transition-colors hover:bg-white/20"
        >
          Transaction History
          <ChevronRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      {/* Clicking specifically on the money value navigates to /wallet */}
      <div className="mt-3">
        <Link
          href="/wallet"
          aria-label="Open wallet details"
          className="inline-block rounded-lg py-0.5 pr-2 font-amount text-3xl font-bold tabular-nums tracking-tight transition-colors hover:bg-white/10 sm:text-4xl"
        >
          {isLoading && !data ? (
            <span className="inline-block h-9 w-44 animate-pulse rounded-lg bg-white/20 align-middle" />
          ) : (
            money(formattedBalance)
          )}
        </Link>
        {showBonus && (
          <p className="mt-1 text-xs font-medium text-white/85">
            Bonus Balance (Spend-only):{" "}
            <span className="font-amount font-bold tabular-nums text-white">
              {money(formattedBonus)}
            </span>
          </p>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2.5 text-sm font-semibold">
        <Link
          href="/wallet"
          className="flex h-10 items-center justify-center gap-2 rounded-xl bg-canvas text-brand transition-colors hover:bg-white"
        >
          <Download className="size-4" aria-hidden /> Add Money
        </Link>
        <Link
          href="/wallet"
          className="flex h-10 items-center justify-center gap-2 rounded-xl border border-white/35 bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <Upload className="size-4" aria-hidden /> Withdraw
        </Link>
      </div>
    </section>
  );
}
