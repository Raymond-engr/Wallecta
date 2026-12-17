"use client";

import { Info } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatNaira } from "@/lib/money";
import { REFERRAL_SIGNUP_BONUS_NGN } from "./constants";

const signupBonus = formatNaira(REFERRAL_SIGNUP_BONUS_NGN, { decimals: 0 });

/** Figma 76:1796 to 76:1798. Holds the page's only h1; reward details sit behind the info tooltip. */
export function ReferralHeader() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    const onPointerDown = (event: MouseEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("mousedown", onPointerDown);
    };
  }, [open]);

  return (
    <header className="pt-[5px]">
      <h1 className="text-4xl font-semibold leading-9 text-navy">Refer &amp; Earn</h1>
      <div ref={wrapRef} className="relative mt-[3px] flex max-w-[560px] items-start gap-2">
        <p className="text-pretty text-base leading-[normal] text-navy/60">
          Invite friends and earn 0.5% of the margin as bonus credit.
        </p>
        <button
          type="button"
          aria-label="How referral rewards work"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-navy/60 transition-colors hover:bg-brand/5 hover:text-brand"
        >
          <Info className="size-4" aria-hidden />
        </button>

        {open && (
          <div className="absolute left-0 top-full z-20 mt-2 w-80 max-w-[calc(100vw-40px)] rounded-xl border border-brand/20 bg-canvas p-3 text-xs leading-[18px] text-navy/75 shadow-[0_10px_30px_rgba(6,6,74,0.12)]">
            <p>
              Earn 0.5% of the margin when a friend you refer completes a bill, eSIM, gift card or flight.
              Bonus credit pays for airtime, data, electricity and cable. It cannot be withdrawn to a bank.
            </p>
            <p className="mt-2">Your friend gets a {signupBonus} welcome bonus when they sign up.</p>
          </div>
        )}
      </div>
    </header>
  );
}
