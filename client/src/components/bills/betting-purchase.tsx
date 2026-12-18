"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CircleHelp,
  Loader2,
  LockKeyhole,
  ShieldAlert,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { PinPad } from "@/components/app/pin-pad";
import { Sheet } from "@/components/app/sheet";
import { normaliseApiError } from "@/lib/api-error";
import { utilityReceiptToHistoryRecord } from "@/lib/bill-records";
import { bettingPlatformById, bettingPlatforms, savedBettingAccounts } from "@/lib/bill-catalog";
import { useIdempotencyKey } from "@/lib/idempotency";
import { formatNaira } from "@/lib/money";
import { isInvalidPinError, PIN_LENGTH, usePinLockout } from "@/lib/pin-lockout";
import { withPin } from "@/lib/pin-vault";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetWalletQuery } from "@/store/api/walletApi";
import { usePayUtilityBillMutation, useVerifyBillMutation } from "@/store/api/servicesApi";
import type {
  BillHistoryRecord,
  BillVerification,
  SavedBettingAccount,
} from "@/types/api/bills";
import { BillHistoryCard } from "./history-card";
import { DetailList } from "./detail-list";
import { PurchaseHelpCard } from "./help-card";
import { ReceiptSheet } from "./receipt-sheet";
import { PurchaseWalletCard } from "./wallet-card";

const MIN_AMOUNT = 100;
const MAX_AMOUNT = 500000;
const QUICK_AMOUNTS = [1000, 2000, 5000, 10000] as const;

const platformTileStyles: Record<string, string> = {
  bet9ja: "bg-gradient-to-br from-[#0c7a3c] to-[#06441f]",
  sportybet: "bg-gradient-to-br from-[#c23a12] to-[#6e1a06]",
  "1xbet": "bg-gradient-to-br from-[#145fc4] to-[#062f6e]",
  betway: "bg-gradient-to-br from-[#3b2a8c] to-[#1c124d]",
};

const savedDotStyles: Record<string, string> = {
  bet9ja: "bg-[#0c7a3c]",
  sportybet: "bg-[#c23a12]",
  "1xbet": "bg-[#145fc4]",
  betway: "bg-[#3b2a8c]",
};

const digitsOnly = (value: string) => value.replace(/\D/g, "").slice(0, 10);

function formatAccountId(value: string) {
  const digits = digitsOnly(value);
  return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7, 10)].filter(Boolean).join(" ");
}

function formatAmountInput(value: string) {
  if (!value) return "";
  return Number(value).toLocaleString("en-NG");
}

function recordToForm(record: BillHistoryRecord) {
  const platformName = record.details.find((row) => row.label === "Platform")?.value;
  const platform =
    bettingPlatforms.find((item) => item.name === platformName) ??
    bettingPlatforms.find((item) => record.title.startsWith(item.name)) ??
    bettingPlatforms[0];
  const accountRow = record.details.find((row) => row.label === "Betting account")?.value ?? "";
  const amount = Math.round(Number(record.amountNgn) || 0);
  return {
    platformId: platform.id,
    customerId: digitsOnly(accountRow),
    amount: String(amount),
  };
}

type BettingPurchaseProps = {
  initialPlatform?: string;
  initialCustomerId?: string;
  initialAmount?: string;
};

export function BettingPurchase({
  initialPlatform,
  initialCustomerId,
  initialAmount,
}: BettingPurchaseProps) {
  const safePlatform = bettingPlatforms.find((platform) => platform.id === initialPlatform)?.id ?? "bet9ja";
  const safeAccount = digitsOnly(initialCustomerId ?? "");
  const safeAmount = (initialAmount ?? "").replace(/\D/g, "").slice(0, 7);

  const { data: walletRes } = useGetWalletQuery();
  const [verifyBill] = useVerifyBillMutation();
  const [payUtilityBill, { isLoading: isPaying }] = usePayUtilityBillMutation();
  const idempotencyKey = useIdempotencyKey();
  const lockout = usePinLockout();

  const [platformId, setPlatformId] = useState(safePlatform);
  const [account, setAccount] = useState(safeAccount);
  const [amountDigits, setAmountDigits] = useState(safeAmount);
  const [verification, setVerification] = useState<BillVerification | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [pendingSavedId, setPendingSavedId] = useState<string | null>(null);
  const [retryNotice, setRetryNotice] = useState("");
  const [pendingAction, setPendingAction] = useState<{
    kind: "retry" | "repeat";
    record: BillHistoryRecord;
  } | null>(null);
  const [sheetStep, setSheetStep] = useState<"closed" | "review" | "pin" | "replace">("closed");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [successRecord, setSuccessRecord] = useState<BillHistoryRecord | null>(null);

  const verifySeq = useRef(0);
  const autoVerified = useRef(false);
  const payingRef = useRef(false);

  const platform = bettingPlatformById(platformId);
  const amountNumber = amountDigits ? Number(amountDigits) : 0;
  const amountValid = amountNumber >= MIN_AMOUNT && amountNumber <= MAX_AMOUNT;
  const amountError =
    amountDigits === ""
      ? ""
      : amountNumber < MIN_AMOUNT
        ? `Enter at least ${formatNaira(MIN_AMOUNT.toFixed(2))}.`
        : amountNumber > MAX_AMOUNT
          ? `Maximum ${formatNaira(MAX_AMOUNT.toFixed(2))} per funding.`
          : "";
  const totalMoney = amountNumber.toFixed(2);
  const balance = walletRes?.data.availableBalance ? Number(walletRes.data.availableBalance) : 204678.33;
  const balanceAfter = balance - amountNumber;
  const shortfall = Math.max(0, amountNumber - balance);
  const insufficient = amountValid && shortfall > 0.005;
  const isVerified = Boolean(verification && verification.customerId === account);
  const canContinue = isVerified && amountValid && !verifying;
  const formattedAccount = formatAccountId(account);
  const maxAffordable = Math.min(Math.floor(balance), MAX_AMOUNT);

  const verifyCustomer = useCallback(
    async (platformToVerify: string, customerIdToVerify: string) => {
      const digits = digitsOnly(customerIdToVerify);
      if (digits.length !== 10) {
        setVerification(null);
        setFieldError("Enter a valid 10-digit account ID to verify.");
        return;
      }
      const seq = verifySeq.current + 1;
      verifySeq.current = seq;
      setVerifying(true);
      setVerification(null);
      setFieldError("");
      try {
        const result = await verifyBill({
          service: "betting",
          provider: platformToVerify,
          customerId: digits,
        }).unwrap();
        if (seq !== verifySeq.current) return;
        setVerification(result.data);
      } catch (error) {
        if (seq !== verifySeq.current) return;
        const normalised = normaliseApiError(
          error,
          "We couldn't verify this account. Check the ID and try again.",
        );
        setVerification(null);
        setFieldError(normalised.fields.customerId ?? normalised.message);
      } finally {
        if (seq === verifySeq.current) setVerifying(false);
      }
    },
    [verifyBill],
  );

  useEffect(() => {
    if (autoVerified.current) return;
    if (safeAccount.length !== 10) return;
    const timer = window.setTimeout(() => {
      autoVerified.current = true;
      void verifyCustomer(safePlatform, safeAccount);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [safeAccount, safePlatform, verifyCustomer]);

  function changePlatform(nextPlatformId: string) {
    if (nextPlatformId === platformId) return;
    const nextPlatform = bettingPlatformById(nextPlatformId);
    verifySeq.current += 1;
    setVerifying(false);
    setPlatformId(nextPlatform.id);
    setAccount("");
    setVerification(null);
    setFieldError("");
    setPendingSavedId(null);
    setHelpOpen(false);
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
  }

  function changeAccount(value: string) {
    verifySeq.current += 1;
    setVerifying(false);
    setAccount(digitsOnly(value));
    setVerification(null);
    setFieldError("");
    setPendingSavedId(null);
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
  }

  function applySavedAccount(saved: SavedBettingAccount) {
    verifySeq.current += 1;
    setVerifying(false);
    setPlatformId(saved.platformId);
    setAccount(saved.customerId);
    setVerification(null);
    setFieldError("");
    setPendingSavedId(null);
    setHelpOpen(false);
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
    void verifyCustomer(saved.platformId, saved.customerId);
  }

  function requestSavedAccount(saved: SavedBettingAccount) {
    const typed = digitsOnly(account);
    if (typed && typed !== saved.customerId) {
      setPendingSavedId(saved.id);
      return;
    }
    applySavedAccount(saved);
  }

  function changeVerifiedAccount() {
    verifySeq.current += 1;
    setVerifying(false);
    setVerification(null);
    setFieldError("");
    idempotencyKey.renew();
    window.setTimeout(() => document.getElementById("betting-account")?.focus(), 0);
  }

  function changeAmount(value: string) {
    setAmountDigits(value.replace(/\D/g, "").slice(0, 7));
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
  }

  function setQuickAmount(value: number) {
    setAmountDigits(String(value));
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
  }

  function useMaxAmount() {
    const max = Math.max(0, Math.min(Math.floor(balance), MAX_AMOUNT));
    setAmountDigits(String(max));
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
  }

  function openReview() {
    if (!canContinue) return;
    setPin("");
    setPinError("");
    setSheetStep("review");
  }

  function reduceToAffordable() {
    if (maxAffordable >= MIN_AMOUNT) {
      setAmountDigits(String(maxAffordable));
      idempotencyKey.renew();
    }
    setSheetStep("closed");
    window.setTimeout(() => {
      const input = document.getElementById("betting-amount");
      input?.scrollIntoView({ block: "center" });
      input?.focus({ preventScroll: true });
    }, 50);
  }

  function focusAmount() {
    setSheetStep("closed");
    window.setTimeout(() => {
      const input = document.getElementById("betting-amount");
      input?.scrollIntoView({ block: "center" });
      input?.focus({ preventScroll: true });
    }, 50);
  }

  function applyRecord(record: BillHistoryRecord, kind: "retry" | "repeat") {
    const target = recordToForm(record);
    verifySeq.current += 1;
    setVerifying(false);
    setPendingAction(null);
    setSheetStep("closed");
    setPlatformId(target.platformId);
    setAccount(target.customerId);
    setAmountDigits(target.amount);
    setVerification(null);
    setFieldError("");
    setPin("");
    setPinError("");
    setPendingSavedId(null);
    setHelpOpen(false);
    setRetryNotice(
      kind === "retry"
        ? "Retry details loaded from your refunded funding. Check them and continue."
        : "Details loaded from your recent funding. Check them and continue.",
    );
    idempotencyKey.renew();
    void verifyCustomer(target.platformId, target.customerId);
    window.setTimeout(() => {
      document.getElementById("betting-buy")?.scrollIntoView({ block: "start" });
    }, 0);
  }

  function requestRecord(record: BillHistoryRecord, kind: "retry" | "repeat") {
    const hasEdits = account.length > 0 || amountDigits.length > 0 || platformId !== "bet9ja";
    if (hasEdits) {
      setPendingAction({ kind, record });
      setSheetStep("replace");
      return;
    }
    applyRecord(record, kind);
  }

  async function submitPayment() {
    if (payingRef.current || isPaying || lockout.isLocked) return;
    if (!verification) {
      setPinError("Verify your betting account before paying.");
      return;
    }
    if (!amountValid) {
      setPinError("Enter a valid amount before paying.");
      setSheetStep("review");
      return;
    }
    if (pin.length !== PIN_LENGTH) {
      setPinError(`Enter your ${PIN_LENGTH}-digit transaction PIN.`);
      return;
    }
    if (insufficient) {
      setPinError("Your wallet balance is too low. Top up your NGN wallet and try again.");
      setSheetStep("review");
      return;
    }

    payingRef.current = true;
    setPinError("");
    try {
      const result = await withPin(pin, () =>
        payUtilityBill({
          idempotencyKey: idempotencyKey.get(),
          service: "betting",
          provider: platform.id,
          providerName: verification.providerName || platform.name,
          customerId: account,
          customerName: verification.customerName,
          accountName: verification.customerName,
          amountNgn: totalMoney,
        }).unwrap(),
      );
      lockout.reset();
      idempotencyKey.renew();
      setPin("");
      setSheetStep("closed");
      setAmountDigits("");
      setRetryNotice("");
      setSuccessRecord(utilityReceiptToHistoryRecord(result.data));
    } catch (error) {
      const normalised = normaliseApiError(
        error,
        "We couldn't confirm this funding. Check your transaction history before trying again.",
      );
      if (isInvalidPinError(normalised)) {
        const result = lockout.recordFailure();
        setPin("");
        if (!result.locked) {
          setPinError(
            `Incorrect PIN. ${result.attemptsLeft} ${
              result.attemptsLeft === 1 ? "attempt" : "attempts"
            } remaining.`,
          );
        } else {
          setPinError("");
        }
      } else if (normalised.code === "INSUFFICIENT_FUNDS" || normalised.code === "AMOUNT_LIMIT") {
        setPinError("");
        setSheetStep("review");
      } else {
        setPinError(normalised.message);
      }
    } finally {
      payingRef.current = false;
    }
  }

  const summaryAccount = isVerified
    ? formattedAccount
    : account.length > 0
      ? "Not verified"
      : "Not provided";
  const summaryName = isVerified && verification ? verification.customerName : "Verify account";
  const totalLabel = amountNumber > 0 ? formatNaira(totalMoney) : "—";
  const pendingPreview = pendingAction ? recordToForm(pendingAction.record) : null;

  return (
    <div>
      <header className="mb-4">
        <h1 className="text-xl font-bold leading-tight tracking-[-0.02em] text-navy sm:text-2xl">
          Betting
        </h1>
        <p className="mt-1 text-sm text-navy/70">
          Send funds to your betting account from your NGN wallet.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
        <div className="min-w-0">
          <section id="betting-buy" aria-labelledby="betting-buy-title" className={cn(card, "p-4 sm:p-5")}>
            <div className="border-b border-navy/10 pb-4">
              <h2 id="betting-buy-title" className="text-base font-bold text-navy sm:text-lg">
                Fund your betting account
              </h2>
              <p className="mt-1 text-sm text-navy/70">
                Pick a platform, verify your account, enter an amount.
              </p>
            </div>

            {retryNotice && (
              <p
                role="status"
                className="mt-4 rounded-xl border border-brand/25 bg-brand/[0.06] px-3 py-2.5 text-sm text-navy"
              >
                {retryNotice}
              </p>
            )}

            <div className="pt-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-navy">
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-[11px] font-bold text-brand">
                    1
                  </span>
                  Select platform
                </span>
                <span className="text-xs text-navy/70">Popular platforms</span>
              </div>
              <div role="group" aria-label="Betting platform" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {bettingPlatforms.map((item) => {
                  const active = item.id === platformId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => changePlatform(item.id)}
                      aria-pressed={active}
                      className={cn(
                        "flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        active
                          ? "border-brand bg-brand/[0.06] shadow-[0_2px_10px_rgba(47,47,228,0.12)]"
                          : "border-navy/15 bg-surface hover:border-brand/35",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-9 place-items-center rounded-xl font-amount text-sm font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_6px_rgba(6,6,74,0.14)]",
                          platformTileStyles[item.id],
                        )}
                        aria-hidden="true"
                      >
                        {item.mark}
                      </span>
                      <span className="text-sm font-bold leading-none text-navy">{item.name}</span>
                      <span className="text-center text-xs leading-tight text-navy/70">{item.tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="betting-account"
                  className="flex items-center gap-2 text-sm font-semibold text-navy"
                >
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-[11px] font-bold text-brand">
                    2
                  </span>
                  {platform.identifierLabel}
                </label>
                <button
                  type="button"
                  onClick={() => setHelpOpen((open) => !open)}
                  aria-expanded={helpOpen}
                  aria-controls="betting-account-help"
                  className="inline-flex min-h-11 items-center gap-1 px-1 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <CircleHelp className="size-3.5" aria-hidden="true" />
                  Where do I find it?
                </button>
              </div>

              {helpOpen && (
                <p
                  id="betting-account-help"
                  className="mb-2 rounded-xl border border-navy/10 bg-surface p-3 text-sm leading-6 text-navy/75"
                >
                  {platform.help} Open the {platform.name} app or website and check your profile or account
                  settings.{" "}
                  <Link href="/support" className="font-semibold text-brand underline underline-offset-2">
                    Contact support
                  </Link>{" "}
                  if you still can&apos;t find it.
                </p>
              )}

              <div className="mb-2.5 flex flex-wrap items-center gap-2">
                <span className="text-xs text-navy/70">Saved</span>
                {savedBettingAccounts.map((saved) => {
                  const selected = isVerified && saved.platformId === platformId && saved.customerId === account;
                  return (
                    <button
                      key={saved.id}
                      type="button"
                      onClick={() => requestSavedAccount(saved)}
                      aria-pressed={selected}
                      className={cn(
                        "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        selected
                          ? "border-brand/40 bg-brand/10 text-navy"
                          : "border-brand/20 bg-surface text-navy hover:border-brand/40",
                      )}
                    >
                      <span
                        className={cn("size-2 rounded-full", savedDotStyles[saved.platformId])}
                        aria-hidden="true"
                      />
                      {saved.label}
                    </button>
                  );
                })}
              </div>

              {pendingSavedId && (
                <div
                  role="alert"
                  className="mb-2 rounded-xl border border-pending/40 bg-pending/15 p-3 text-sm text-navy"
                >
                  <p className="font-semibold">Replace the account ID you entered?</p>
                  <p className="mt-0.5 text-navy/75">
                    {savedBettingAccounts.find((saved) => saved.id === pendingSavedId)?.label} will replace the
                    account ID currently in the field.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const saved = savedBettingAccounts.find((item) => item.id === pendingSavedId);
                        if (saved) applySavedAccount(saved);
                      }}
                      className="inline-flex min-h-11 items-center rounded-control bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover"
                    >
                      Use saved account
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingSavedId(null)}
                      className="inline-flex min-h-11 items-center rounded-control border border-navy/15 bg-white px-3 text-sm font-semibold text-navy hover:bg-surface"
                    >
                      Keep my entry
                    </button>
                  </div>
                </div>
              )}

              <div
                className={cn(
                  "flex items-stretch gap-1 rounded-control border bg-white p-1 pl-3 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15",
                  fieldError ? "border-danger/60" : "border-navy/30",
                )}
              >
                <input
                  id="betting-account"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={formatAccountId(account)}
                  onChange={(event) => changeAccount(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      if (!isVerified) void verifyCustomer(platformId, account);
                    }
                  }}
                  placeholder={platform.placeholder}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={`betting-account-hint${fieldError ? " betting-account-error" : ""}`}
                  disabled={verifying}
                  className="h-11 min-w-0 flex-1 bg-transparent font-amount text-base font-bold tracking-[0.04em] text-navy outline-none placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:tracking-normal placeholder:text-navy/50 disabled:opacity-60"
                />
                {isVerified ? (
                  <span className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] bg-success/15 px-3 text-xs font-semibold text-success-strong ring-1 ring-inset ring-success/30">
                    <Check className="size-3.5" aria-hidden="true" /> Verified
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void verifyCustomer(platformId, account)}
                    disabled={verifying}
                    aria-busy={verifying}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-65"
                  >
                    {verifying && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                    {verifying ? "Verifying…" : "Verify"}
                  </button>
                )}
              </div>
              <p id="betting-account-hint" className="mt-2 text-xs leading-5 text-navy/70">
                {platform.help}
              </p>
              {fieldError && (
                <p
                  id="betting-account-error"
                  role="alert"
                  className="mt-1 text-sm font-semibold text-danger-strong"
                >
                  {fieldError}
                </p>
              )}

              {isVerified && verification && (
                <div className="mt-3 flex items-center gap-3 rounded-xl border border-success/30 bg-success/[0.07] px-3 py-2.5">
                  <span
                    className="grid size-8 shrink-0 place-items-center rounded-full bg-success/15 text-success-strong"
                    aria-hidden="true"
                  >
                    <Check className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-navy/70">Account name</p>
                    <p className="break-words text-sm font-bold text-navy">{verification.customerName}</p>
                    <p className="break-words text-xs text-navy/70">
                      {verification.meta ?? "Account active · Verified"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={changeVerifiedAccount}
                    className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 text-xs font-semibold text-navy/70 transition-colors hover:bg-navy/5"
                  >
                    Change
                  </button>
                </div>
              )}
            </div>

            <div className="pt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="betting-amount"
                  className="flex items-center gap-2 text-sm font-semibold text-navy"
                >
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-[11px] font-bold text-brand">
                    3
                  </span>
                  Amount
                </label>
                <span className="text-xs text-navy/70">
                  Min {formatNaira(MIN_AMOUNT.toFixed(2))} · Max {formatNaira(MAX_AMOUNT.toFixed(2))}
                </span>
              </div>

              <div role="group" aria-label="Quick amounts" className="grid grid-cols-4 gap-2">
                {QUICK_AMOUNTS.map((value) => {
                  const selected = amountDigits !== "" && amountNumber === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setQuickAmount(value)}
                      aria-pressed={selected}
                      className={cn(
                        "inline-flex min-h-11 items-center justify-center rounded-xl border px-1 font-amount text-xs font-bold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        selected
                          ? "border-brand bg-brand/10 text-brand"
                          : "border-navy/15 bg-surface text-navy hover:border-brand/35",
                      )}
                    >
                      {formatNaira(value.toFixed(2)).replace(".00", "")}
                    </button>
                  );
                })}
              </div>

              <div
                className={cn(
                  "mt-2.5 flex items-center gap-2 rounded-control border bg-white px-3 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15",
                  amountError ? "border-danger/60" : "border-navy/30",
                )}
              >
                <span className="font-amount text-base font-bold text-navy" aria-hidden="true">
                  ₦
                </span>
                <input
                  id="betting-amount"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={formatAmountInput(amountDigits)}
                  onChange={(event) => changeAmount(event.target.value)}
                  placeholder="Enter amount"
                  aria-invalid={Boolean(amountError)}
                  aria-describedby={`betting-amount-hint${amountError ? " betting-amount-error" : ""}`}
                  className="h-11 min-w-0 flex-1 bg-transparent font-amount text-base font-bold tabular-nums text-navy outline-none placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-navy/50"
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p id="betting-amount-hint" className="text-xs leading-5 text-navy/70">
                  Available{" "}
                  <span className="font-amount font-semibold text-navy">{formatNaira(balance.toFixed(2))}</span>{" "}
                  · Funds are added to your betting account.
                </p>
                <button
                  type="button"
                  onClick={useMaxAmount}
                  className="inline-flex min-h-11 items-center px-1 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Use max
                </button>
              </div>
              {amountError && (
                <p
                  id="betting-amount-error"
                  role="alert"
                  className="mt-1 text-sm font-semibold text-danger-strong"
                >
                  {amountError}
                </p>
              )}
            </div>

            <p className="sr-only" aria-live="polite">
              {amountNumber > 0 ? `Total to pay ${formatNaira(totalMoney)}` : ""}
            </p>
            <div className="mt-4 rounded-xl border border-navy/10 bg-surface p-3.5">
              <div className="flex items-center justify-between gap-3 py-0.5 text-sm">
                <span className="text-navy/70">Platform</span>
                <span className="text-right font-semibold text-navy">{platform.name}</span>
              </div>
              <div className="flex items-center justify-between gap-3 py-0.5 text-sm">
                <span className="text-navy/70">Account ID</span>
                <span
                  className={cn(
                    "text-right font-semibold",
                    isVerified ? "font-amount tabular-nums text-navy" : "text-danger-strong",
                  )}
                >
                  {summaryAccount}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-0.5 text-sm">
                <span className="text-navy/70">Account name</span>
                <span className="max-w-[60%] break-words text-right font-semibold text-navy">
                  {summaryName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-0.5 text-sm">
                <span className="text-navy/70">Wallet balance</span>
                <span className="text-right font-amount font-semibold tabular-nums text-navy">
                  {formatNaira(balance.toFixed(2))}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-0.5 text-sm">
                <span className="text-navy/70">Balance after</span>
                <span
                  className={cn(
                    "text-right font-amount font-semibold tabular-nums",
                    insufficient ? "text-danger-strong" : "text-navy",
                  )}
                >
                  {amountValid
                    ? insufficient
                      ? `${formatNaira(shortfall.toFixed(2))} short`
                      : formatNaira(balanceAfter.toFixed(2))
                    : "—"}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 border-t border-navy/10 pt-2.5">
                <span className="text-sm font-semibold text-navy">Total to pay</span>
                <span className="font-amount text-xl font-bold tabular-nums text-navy">{totalLabel}</span>
              </div>
            </div>

            {insufficient && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-danger/25 bg-danger/10 p-3 text-sm text-navy"
              >
                <p className="font-semibold">
                  Your wallet is {formatNaira(shortfall.toFixed(2))} short for this funding.
                </p>
                <p className="mt-0.5 text-navy/75">
                  Top up your NGN wallet or reduce the amount. You will see the exact shortfall before paying.
                </p>
                <Link
                  href="/wallet"
                  className="mt-1 inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-2"
                >
                  Top up NGN wallet
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={openReview}
              disabled={!canContinue}
              aria-describedby={!canContinue ? "betting-continue-hint" : undefined}
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LockKeyhole className="size-4" aria-hidden="true" />
              Send to {platform.name}
              {amountNumber > 0 && (
                <span className="border-l border-white/30 pl-2.5 font-amount tabular-nums">
                  {formatNaira(totalMoney)}
                </span>
              )}
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
            {!canContinue && (
              <p id="betting-continue-hint" className="mt-2 text-center text-sm text-navy/70">
                {verifying
                  ? "Verifying your account…"
                  : !isVerified
                    ? "Verify your account to continue."
                    : amountDigits === ""
                      ? "Enter an amount to continue."
                      : amountError || "Enter an amount between ₦100 and ₦500,000."}
              </p>
            )}
            {lockout.isLocked && (
              <p role="status" className="mt-2 text-center text-sm font-semibold text-danger-strong">
                PIN entry is locked for {lockout.remainingLabel}.{" "}
                <Link href="/settings?section=security" className="underline underline-offset-2">
                  Reset PIN in Settings
                </Link>
              </p>
            )}
            <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs text-navy/70">
              <ShieldCheck className="size-3.5 text-success-strong" aria-hidden="true" />
              Confirmed with your 6-digit transaction PIN.
            </p>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <PurchaseWalletCard bonusNote="kept separate and not used for betting top-ups." />
          <BillHistoryCard
            title="Recent fundings"
            service="betting"
            limit={3}
            onRetry={(record) => requestRecord(record, "retry")}
            onRepeat={(record) => requestRecord(record, "repeat")}
          />
          <PurchaseHelpCard
            subtitle="We're online 24/7 for delayed or failed wallet credits."
            items={[
              { icon: Zap, label: "Betting account credited after payment" },
              { icon: ShieldCheck, label: "Account name confirmed before funding" },
              { icon: LockKeyhole, label: "Encrypted NGN wallet payment" },
              { icon: ShieldAlert, label: "18+ · Play responsibly. Licensed operators only." },
            ]}
          />
        </div>
      </div>

      <Sheet
        open={sheetStep !== "closed"}
        onClose={() => {
          if (isPaying) return;
          if (sheetStep === "replace") {
            setPendingAction(null);
          }
          setSheetStep("closed");
          setPin("");
          setPinError("");
        }}
        title={
          sheetStep === "pin"
            ? "Enter transaction PIN"
            : sheetStep === "replace"
              ? "Replace current details?"
              : "Confirm funding"
        }
        onBack={
          sheetStep === "pin"
            ? () => {
                setSheetStep("review");
                setPin("");
                setPinError("");
              }
            : undefined
        }
        backLabel="Back to funding details"
        preventClose={isPaying}
      >
        {sheetStep === "replace" && pendingAction && pendingPreview && (
          <div>
            <p className="text-sm leading-6 text-navy/75">
              Loading these{" "}
              {pendingAction.kind === "retry" ? "retry" : "past funding"} details will replace the platform,
              account ID and amount currently in the form.
            </p>
            <div className="mt-4">
              <DetailList
                rows={[
                  {
                    label: "Platform",
                    value: bettingPlatformById(pendingPreview.platformId).name,
                  },
                  { label: "Account ID", value: formatAccountId(pendingPreview.customerId) },
                  {
                    label: "Amount",
                    value: formatNaira(Number(pendingPreview.amount || 0).toFixed(2)),
                  },
                ]}
              />
            </div>
            <button
              type="button"
              onClick={() => applyRecord(pendingAction.record, pendingAction.kind)}
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Use {bettingPlatformById(pendingPreview.platformId).name} details
            </button>
            <button
              type="button"
              onClick={() => {
                setPendingAction(null);
                setSheetStep("closed");
              }}
              className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-control border border-navy/15 bg-white px-4 text-sm font-semibold text-navy transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Keep my entry
            </button>
          </div>
        )}

        {sheetStep === "review" && (
          <div>
            <div className="rounded-2xl border border-navy/10 bg-surface p-4 text-center">
              <p className="text-xs font-medium text-navy/70">Amount to pay</p>
              <p className="mt-1 font-amount text-[26px] font-bold tabular-nums text-navy">
                {formatNaira(totalMoney)}
              </p>
            </div>

            <div className="mt-4">
              <DetailList
                rows={[
                  { label: "Platform", value: platform.name },
                  { label: "Account ID", value: formattedAccount },
                  { label: "Account name", value: verification?.customerName ?? "—" },
                  { label: "Status", value: verification?.meta ?? "Account active · Verified" },
                  { label: "Wallet balance", value: formatNaira(balance.toFixed(2)) },
                  {
                    label: "Balance after",
                    value: insufficient
                      ? `${formatNaira(shortfall.toFixed(2))} short`
                      : formatNaira(balanceAfter.toFixed(2)),
                  },
                ]}
              />
            </div>

            {insufficient ? (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-danger/25 bg-danger/10 p-3 text-sm text-navy"
              >
                <p className="font-semibold">
                  Add {formatNaira(shortfall.toFixed(2))} to your NGN wallet to send this amount.
                </p>
                <p className="mt-0.5 text-navy/75">
                  Your current balance is {formatNaira(balance.toFixed(2))}. You have not been charged.
                </p>
                <div className="mt-2 flex flex-col gap-2">
                  <Link
                    href="/wallet"
                    onClick={() => setSheetStep("closed")}
                    className="inline-flex min-h-12 items-center justify-center rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    Top up NGN wallet (add {formatNaira(shortfall.toFixed(2))})
                  </Link>
                  {maxAffordable >= MIN_AMOUNT ? (
                    <button
                      type="button"
                      onClick={reduceToAffordable}
                      className="inline-flex min-h-11 items-center justify-center rounded-control border border-navy/15 bg-white px-4 text-sm font-semibold text-navy transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      Reduce to {formatNaira(maxAffordable.toFixed(2))}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={focusAmount}
                      className="inline-flex min-h-11 items-center justify-center rounded-control border border-navy/15 bg-white px-4 text-sm font-semibold text-navy transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      Change amount
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  if (!verification) return;
                  if (insufficient) return;
                  setPin("");
                  setPinError("");
                  setSheetStep("pin");
                }}
                className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <ShieldCheck className="size-4" aria-hidden="true" />
                Continue to PIN
              </button>
            )}
            <p className="mt-2 text-center text-sm text-navy/70">
              Payment is taken from your NGN wallet.
            </p>
          </div>
        )}

        {sheetStep === "pin" && (
          <div>
            <p className="text-sm leading-6 text-navy/75">
              Send <strong className="font-amount font-bold text-navy">{formatNaira(totalMoney)}</strong> to{" "}
              <strong className="font-semibold text-navy">{platform.name}</strong>.
              <br />
              Account{" "}
              <strong className="font-amount font-semibold text-navy">{formattedAccount}</strong>
              {verification ? (
                <>
                  {" "}
                  · <strong className="font-semibold text-navy">{verification.customerName}</strong>
                </>
              ) : null}
            </p>
            <div className="mt-4">
              <PinPad
                value={pin}
                onChange={(next) => {
                  setPin(next);
                  if (pinError) setPinError("");
                }}
                onSubmit={() => void submitPayment()}
                isSubmitting={isPaying}
                error={pinError}
                locked={lockout.isLocked}
                lockRemainingLabel={lockout.remainingLabel}
                submitLabel="Confirm & pay"
                submitAmount={formatNaira(totalMoney)}
              />
            </div>
          </div>
        )}
      </Sheet>

      <ReceiptSheet record={successRecord} onClose={() => setSuccessRecord(null)} />
    </div>
  );
}
