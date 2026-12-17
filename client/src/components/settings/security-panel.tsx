"use client";

import { useState } from "react";
import { Check, Eye, EyeOff, KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { normaliseApiError } from "@/lib/api-error";
import { withPin } from "@/lib/pin-vault";
import { control } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { changePasswordSchema, transactionPinSchema } from "@/lib/validations/settings";
import {
  useChangePasswordMutation,
  useGetMeQuery,
  useUpdateTransactionPinMutation,
} from "@/store/api/authApi";
import { useAppSelector } from "@/store/hooks";
import { panel } from "./styles";

export function SecurityPanel() {
  const authUser = useAppSelector((s) => s.auth.user);
  const { data: meData } = useGetMeQuery();
  const user = meData?.data ?? authUser;
  const hasPin = user?.hasTransactionPin ?? true;

  const [updatePin, { isLoading: isUpdatingPin }] = useUpdateTransactionPinMutation();
  const [changePassword, { isLoading: isChangingPassword }] = useChangePasswordMutation();

  // Transaction PIN state (cleared on every attempt)
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinError, setPinError] = useState("");

  // Password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwErrors, setPwErrors] = useState<Record<string, string>>({});

  const clearPinInputs = () => {
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError("");

    if (hasPin && !/^\d{4}$/.test(currentPin)) {
      setPinError("Enter your current 4-digit PIN");
      return;
    }

    const parsed = transactionPinSchema.safeParse({ currentPin, newPin, confirmPin });
    if (!parsed.success) {
      setPinError(parsed.error.issues[0]?.message ?? "Check your PIN details");
      return;
    }

    try {
      const run = () => updatePin({ currentPin: hasPin ? currentPin : undefined, newPin }).unwrap();
      const res = hasPin ? await withPin(currentPin, run) : await run();
      toast.success(res.message || "Transaction PIN updated");
      clearPinInputs();
    } catch (err) {
      clearPinInputs();
      const normalised = normaliseApiError(err);
      if (normalised.code === "INVALID_PIN") {
        setPinError(
          normalised.remainingAttempts !== undefined
            ? `Incorrect current PIN. ${normalised.remainingAttempts} attempts left.`
            : "Incorrect current PIN.",
        );
      } else if (normalised.code === "PIN_LOCKED") {
        setPinError("PIN is locked for 30 minutes due to multiple failed attempts.");
      } else {
        setPinError(normalised.message);
      }
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwErrors({});

    const parsed = changePasswordSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) errs[key] = issue.message;
      });
      setPwErrors(errs);
      return;
    }

    try {
      const res = await changePassword({
        currentPassword: parsed.data.currentPassword,
        newPassword: parsed.data.newPassword,
      }).unwrap();
      toast.success(res.message || "Password updated");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      const normalised = normaliseApiError(err);
      if (Object.keys(normalised.fields).length > 0) {
        setPwErrors(normalised.fields);
      } else {
        toast.error(normalised.message);
      }
    }
  };

  return (
    <div className="grid min-w-0 grid-cols-1 gap-3">
      {/* Transaction PIN section */}
      <section
        id="transaction-pin"
        aria-labelledby="security-pin-heading"
        className={cn(panel, "px-4 py-6 sm:px-6")}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
              <KeyRound className="size-4" strokeWidth={1.8} aria-hidden />
            </span>
            <div>
              <h2 id="security-pin-heading" className="text-base font-bold text-navy sm:text-lg">
                Transaction PIN
              </h2>
              <p className="text-xs text-navy/70">
                Required to authorize transfers, bills, gift cards, and withdrawals.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-success/15 px-2.5 py-1 text-xs font-semibold text-success-strong">
            <Check className="size-3.5" strokeWidth={2.2} aria-hidden />
            {hasPin ? "PIN Active" : "Not Set"}
          </span>
        </div>

        <form onSubmit={handlePinSubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {hasPin && (
            <div>
              <label htmlFor="current-pin" className="mb-1.5 block text-xs font-semibold text-navy">
                Current PIN
              </label>
              <input
                id="current-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="off"
                value={currentPin}
                onChange={(e) => {
                  setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                  if (pinError) setPinError("");
                }}
                placeholder="••••"
                className={cn(control, "font-amount tabular-nums w-full px-3.5 tracking-[0.35em] placeholder:text-navy/65")}
              />
            </div>
          )}

          <div>
            <label htmlFor="new-pin" className="mb-1.5 block text-xs font-semibold text-navy">
              New 4-Digit PIN
            </label>
            <input
              id="new-pin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              autoComplete="new-password"
              value={newPin}
              onChange={(e) => {
                setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                if (pinError) setPinError("");
              }}
              placeholder="••••"
              className={cn(control, "font-amount tabular-nums w-full px-3.5 tracking-[0.35em] placeholder:text-navy/65")}
            />
          </div>

          <div>
            <label htmlFor="confirm-pin" className="mb-1.5 block text-xs font-semibold text-navy">
              Confirm New PIN
            </label>
            <input
              id="confirm-pin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              autoComplete="new-password"
              value={confirmPin}
              onChange={(e) => {
                setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                if (pinError) setPinError("");
              }}
              placeholder="••••"
              className={cn(control, "font-amount tabular-nums w-full px-3.5 tracking-[0.35em] placeholder:text-navy/65")}
            />
          </div>

          {pinError && (
            <p role="alert" className="text-xs font-medium text-danger-strong sm:col-span-3">
              {pinError}
            </p>
          )}

          <div className="flex items-center justify-between gap-3 sm:col-span-3">
            <p className="text-xs text-navy/65">
              5 failed PIN attempts lock transactions for 30 minutes.
            </p>
            <button
              type="submit"
              disabled={isUpdatingPin}
              className="h-11 shrink-0 rounded-control bg-brand px-5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
            >
              {isUpdatingPin ? "Updating..." : hasPin ? "Update PIN" : "Set PIN"}
            </button>
          </div>
        </form>
      </section>

      {/* Change Password section */}
      <section
        id="change-password"
        aria-labelledby="security-password-heading"
        className={cn(panel, "px-4 py-6 sm:px-6")}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
              <LockKeyhole className="size-4" strokeWidth={1.8} aria-hidden />
            </span>
            <div>
              <h2 id="security-password-heading" className="text-base font-bold text-navy sm:text-lg">
                Change Password
              </h2>
              <p className="text-xs text-navy/70">
                Use at least 8 characters with an uppercase letter and a number.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowPasswords((prev) => !prev)}
            aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
            className="inline-flex h-9 items-center gap-1.5 rounded-control border border-navy/15 bg-surface px-3 text-xs font-semibold text-navy transition-colors hover:bg-brand/5"
          >
            {showPasswords ? <EyeOff className="size-3.5" aria-hidden /> : <Eye className="size-3.5" aria-hidden />}
            <span>{showPasswords ? "Hide" : "Show"}</span>
          </button>
        </div>

        <form onSubmit={handlePasswordSubmit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="current-password" className="mb-1.5 block text-xs font-semibold text-navy">
              Current Password
            </label>
            <input
              id="current-password"
              type={showPasswords ? "text" : "password"}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              className={cn(control, "w-full px-3.5 placeholder:text-navy/65")}
            />
            {pwErrors.currentPassword && (
              <p className="mt-1 text-xs font-medium text-danger-strong">{pwErrors.currentPassword}</p>
            )}
          </div>

          <div>
            <label htmlFor="new-password" className="mb-1.5 block text-xs font-semibold text-navy">
              New Password
            </label>
            <input
              id="new-password"
              type={showPasswords ? "text" : "password"}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Minimum 8 characters"
              className={cn(control, "w-full px-3.5 placeholder:text-navy/65")}
            />
            {pwErrors.newPassword && (
              <p className="mt-1 text-xs font-medium text-danger-strong">{pwErrors.newPassword}</p>
            )}
          </div>

          <div>
            <label htmlFor="confirm-password" className="mb-1.5 block text-xs font-semibold text-navy">
              Confirm New Password
            </label>
            <input
              id="confirm-password"
              type={showPasswords ? "text" : "password"}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              className={cn(control, "w-full px-3.5 placeholder:text-navy/65")}
            />
            {pwErrors.confirmPassword && (
              <p className="mt-1 text-xs font-medium text-danger-strong">{pwErrors.confirmPassword}</p>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 sm:col-span-2">
            <p className="flex items-center gap-1.5 text-xs text-navy/65">
              <ShieldCheck className="size-4 text-brand" aria-hidden />
              Email OTP is required on sign-ins from unrecognised devices.
            </p>
            <button
              type="submit"
              disabled={isChangingPassword}
              className="h-11 shrink-0 rounded-control bg-brand px-5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
            >
              {isChangingPassword ? "Saving..." : "Update Password"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
