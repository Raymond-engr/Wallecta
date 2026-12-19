"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { formatNaira } from "@/lib/money";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetWalletQuery } from "@/store/api/walletApi";

/**
 * Compact NGN wallet summary used on bill and purchase screens.
 * Funding is clearly named so it is not confused with other actions.
 */
export function PurchaseWalletCard({
  showBonusNote = true,
  bonusNote = "kept separate and not used for bill payments.",
  className,
}: {
  showBonusNote?: boolean;
  bonusNote?: string;
  className?: string;
}) {
  const { data: walletRes } = useGetWalletQuery();
  const availableBalance = walletRes?.data.availableBalance
    ? formatNaira(walletRes.data.availableBalance)
    : "₦204,678.33";
  const bonusBalance = walletRes?.data.bonusBalance
    ? formatNaira(walletRes.data.bonusBalance)
    : "₦1,250.00";

  return (
    <section
      aria-label="NGN Wallet summary"
      className={cn(card, "relative overflow-hidden bg-surface px-5 pb-5 pt-4", className)}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-sm font-bold text-navy">NGN Wallet</h2>
          <span className="size-4 rounded-full bg-brand/15" aria-hidden="true" />
        </div>
        <Link
          href="/wallet"
          className="inline-flex min-h-11 items-center gap-0.5 -mr-2 px-2 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          Top up NGN wallet <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-1">
        <p className="text-xs text-navy/70">Available balance</p>
        <Link
          href="/wallet"
          aria-label={`View NGN wallet, available balance ${availableBalance}`}
          className="inline-flex min-h-11 items-center font-amount text-[26px] font-bold leading-tight tabular-nums text-navy hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {availableBalance}
        </Link>
      </div>

      {showBonusNote && (
        <p className="relative z-10 mt-1 text-xs leading-5 text-navy/70">
          Bonus balance: <span className="font-amount font-semibold text-brand">{bonusBalance}</span> —{" "}
          {bonusNote}
        </p>
      )}

      <Image
        src="/images/crypto/portfolio-wave.svg"
        alt=""
        width={808}
        height={76}
        className="pointer-events-none absolute -bottom-2 left-[-45%] h-16 w-[190%] max-w-none opacity-90"
      />
    </section>
  );
}
