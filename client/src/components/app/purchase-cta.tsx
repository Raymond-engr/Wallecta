"use client";

import type { ReactNode } from "react";
import { ArrowRight, LockKeyhole, ShieldCheck } from "lucide-react";
import { PIN_LENGTH } from "@/lib/pin-lockout";

type PurchaseCtaProps = {
  /** Primary action label, e.g. "Pay bill", "Buy eSIM", "Buy Airtime". */
  label: string;
  /** Optional formatted amount displayed after a vertical divider inside the button. */
  amount?: string | null;
  type?: "button" | "submit";
  id?: string;
  onClick?: () => void;
  disabled?: boolean;
  /** Optional helper text shown centered directly below the button (e.g. validation hint). */
  hint?: ReactNode;
  hintId?: string;
  /** Whether to show the standardized transaction PIN caption below the button. */
  showPinNote?: boolean;
  className?: string;
};

/**
 * Unified primary purchase CTA used across all service pages (bills, eSIM,
 * airtime, gift cards, crypto, and flights).
 */
export function PurchaseCta({
  label,
  amount,
  type = "button",
  id,
  onClick,
  disabled,
  hint,
  hintId,
  showPinNote = true,
  className,
}: PurchaseCtaProps) {
  return (
    <div className={className}>
      <button
        id={id}
        type={type}
        onClick={onClick}
        disabled={disabled}
        aria-describedby={hint && hintId ? hintId : undefined}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
      >
        <LockKeyhole className="size-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
        {amount && (
          <span className="border-l border-white/30 pl-2.5 font-amount tabular-nums">
            {amount}
          </span>
        )}
        <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
      </button>

      {hint && (
        <p id={hintId} className="mt-2 text-center text-xs text-navy/70">
          {hint}
        </p>
      )}

      {showPinNote && (
        <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs text-navy/70">
          <ShieldCheck className="size-3.5 shrink-0 text-success-strong" aria-hidden="true" />
          Confirmed with your {PIN_LENGTH}-digit transaction PIN.
        </p>
      )}
    </div>
  );
}
