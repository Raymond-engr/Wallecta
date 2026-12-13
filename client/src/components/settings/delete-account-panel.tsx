"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { normaliseApiError } from "@/lib/api-error";
import { formatNaira } from "@/lib/money";
import { withPin } from "@/lib/pin-vault";
import { control } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { deleteAccountSchema } from "@/lib/validations/settings";
import { useDeleteAccountMutation } from "@/store/api/authApi";
import { useGetWalletQuery } from "@/store/api/walletApi";
import { panel } from "./styles";

export function DeleteAccountPanel() {
  const router = useRouter();
  const { data: walletData } = useGetWalletQuery();
  const [deleteAccount, { isLoading }] = useDeleteAccountMutation();

  const [confirmation, setConfirmation] = useState("");
  const [pinDigits, setPinDigits] = useState(["", "", "", ""]);
  const [errorMsg, setErrorMsg] = useState("");
  const [activeBalanceMsg, setActiveBalanceMsg] = useState("");
  const pinRefs = useRef<(HTMLInputElement | null)[]>([]);

  const availableBalance = Number(walletData?.data.availableBalance ?? "0");
  const lockedBalance = Number(walletData?.data.lockedBalance ?? "0");
  const hasBalance = availableBalance > 0 || lockedBalance > 0;

  const handlePinChange = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    const next = [...pinDigits];
    next[index] = digit;
    setPinDigits(next);
    if (errorMsg) setErrorMsg("");
    if (digit && index < 3) {
      pinRefs.current[index + 1]?.focus();
    }
  };

  const handlePinKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !pinDigits[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setActiveBalanceMsg("");

    const parsed = deleteAccountSchema.safeParse({ confirmation });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? "Type DELETE to confirm");
      return;
    }

    const pin = pinDigits.join("");
    if (pin.length < 4) {
      setErrorMsg("Enter your 4-digit transaction PIN");
      return;
    }

    try {
      const res = await withPin(pin, () => deleteAccount({ confirmation: "DELETE" }).unwrap());
      setPinDigits(["", "", "", ""]);
      toast.success(res.message || "Account deleted");
      router.push("/login");
    } catch (err) {
      setPinDigits(["", "", "", ""]);
      const normalised = normaliseApiError(err);
      if (normalised.code === "ACTIVE_BALANCE_EXISTS") {
        setActiveBalanceMsg(normalised.message);
      } else if (normalised.code === "INVALID_PIN") {
        setErrorMsg(
          normalised.remainingAttempts !== undefined
            ? `Wrong PIN. ${normalised.remainingAttempts} attempts left.`
            : "Wrong transaction PIN.",
        );
      } else if (normalised.code === "PIN_LOCKED") {
        setErrorMsg("PIN locked for 30 minutes due to multiple failed attempts.");
      } else {
        setErrorMsg(normalised.message);
      }
    }
  };

  return (
    <section
      aria-labelledby="delete-account-heading"
      className={cn(panel, "border-danger/25 px-4 py-6 sm:px-6")}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-danger/10 text-danger-strong">
          <Trash2 className="size-5" strokeWidth={1.75} aria-hidden />
        </span>
        <div>
          <h2 id="delete-account-heading" className="text-base font-bold text-danger-strong sm:text-lg">
            Delete Account
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-navy/75">
            Permanently close your Wallecta account, remove saved beneficiaries, and revoke all active sessions. This action cannot be undone.
          </p>
        </div>
      </div>

      {hasBalance && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
            <div className="text-xs text-navy">
              <p className="font-bold">Wallet balance must be ₦0.00 before deletion</p>
              <p className="mt-0.5 text-navy/75">
                Current available balance:{" "}
                <span className="font-amount font-bold tabular-nums text-ink-strong">
                  {formatNaira(walletData?.data.availableBalance ?? "0")}
                </span>
              </p>
            </div>
          </div>
          <Link
            href="/wallet"
            className="inline-flex h-9 shrink-0 items-center rounded-control bg-navy px-3.5 text-xs font-semibold text-white transition-colors hover:bg-navy/90"
          >
            Withdraw Funds
          </Link>
        </div>
      )}

      {activeBalanceMsg && (
        <div role="alert" className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-4 text-xs text-danger-strong">
          <p className="font-bold">Account deletion blocked: Active balance exists</p>
          <p className="mt-1">{activeBalanceMsg}</p>
          <Link href="/wallet" className="mt-2 inline-block font-bold underline">
            Go to Wallet to withdraw first
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 grid grid-cols-1 gap-5">
        <div>
          <label htmlFor="delete-confirmation" className="mb-1.5 block text-xs font-semibold text-navy">
            Type <span className="font-bold text-danger-strong">DELETE</span> to confirm
          </label>
          <input
            id="delete-confirmation"
            type="text"
            autoComplete="off"
            value={confirmation}
            onChange={(e) => {
              setConfirmation(e.target.value);
              if (errorMsg) setErrorMsg("");
            }}
            placeholder="DELETE"
            className={cn(control, "w-full max-w-xs px-3.5 font-semibold placeholder:text-navy/65")}
          />
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-navy">Enter 4-Digit Transaction PIN</p>
          <div className="flex items-center gap-2.5">
            {pinDigits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  pinRefs.current[idx] = el;
                }}
                type="password"
                inputMode="numeric"
                maxLength={1}
                aria-label={`PIN digit ${idx + 1}`}
                value={digit}
                onChange={(e) => handlePinChange(idx, e.target.value)}
                onKeyDown={(e) => handlePinKeyDown(idx, e)}
                className={cn(
                  control,
                  "font-amount tabular-nums size-12 text-center text-base font-bold",
                )}
              />
            ))}
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-medium text-danger-strong">
            {errorMsg}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-navy/10 pt-4">
          <p className="text-xs text-navy/65">
            Need help instead?{" "}
            <Link href="/settings?section=help" className="font-semibold text-brand hover:underline">
              Contact Support
            </Link>
          </p>
          <button
            type="submit"
            disabled={isLoading}
            className="h-11 rounded-control bg-danger-strong px-5 text-xs font-semibold text-white transition-colors hover:bg-danger disabled:opacity-60"
          >
            {isLoading ? "Deleting Account..." : "Permanently Delete Account"}
          </button>
        </div>
      </form>
    </section>
  );
}
