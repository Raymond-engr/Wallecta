"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CircleHelp,
  Loader2,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { PinPad } from "@/components/app/pin-pad";
import { Sheet } from "@/components/app/sheet";
import { isInvalidPinError, PIN_LENGTH, usePinLockout } from "@/lib/pin-lockout";
import { utilityReceiptToHistoryRecord } from "@/lib/bill-records";
import { cablePlanById, cableProviderById, cableProviders, savedCableAccounts } from "@/lib/bill-catalog";
import { normaliseApiError } from "@/lib/api-error";
import { useIdempotencyKey } from "@/lib/idempotency";
import { formatNaira } from "@/lib/money";
import { withPin } from "@/lib/pin-vault";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetWalletQuery } from "@/store/api/walletApi";
import { usePayUtilityBillMutation, useVerifyBillMutation } from "@/store/api/servicesApi";
import type { BillHistoryRecord, BillVerification, SavedCableAccount } from "@/types/api/bills";
import { BillHistoryCard } from "./history-card";
import { DetailList } from "./detail-list";
import { PurchaseHelpCard } from "./help-card";
import { ReceiptSheet } from "./receipt-sheet";
import { PurchaseWalletCard } from "./wallet-card";

const MONTH_OPTIONS = [1, 3, 6, 12] as const;

const providerTileStyles: Record<string, string> = {
  dstv: "bg-gradient-to-br from-[#155fc4] to-[#073678]",
  gotv: "bg-gradient-to-br from-[#1e8a45] to-[#0b4a24]",
  startimes: "bg-gradient-to-br from-[#c24a0c] to-[#7a1c06]",
  showmax: "bg-gradient-to-br from-[#d92b4b] to-[#7a0a24]",
};

const savedDotStyles: Record<string, string> = {
  dstv: "bg-[#0a4aa6]",
  gotv: "bg-[#147a3c]",
  startimes: "bg-[#9e260c]",
  showmax: "bg-[#8e0a28]",
};

const digitsOnly = (value: string) => value.replace(/\D/g, "").slice(0, 10);

function formatCustomerId(value: string) {
  const digits = digitsOnly(value);
  return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7, 10)].filter(Boolean).join(" ");
}

function activeUntilLabel(months: number) {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function durationLabel(months: number) {
  return months === 1 ? "1 month" : `${months} months`;
}

type CablePurchaseProps = {
  initialProvider?: string;
  initialPlan?: string;
  initialCustomerId?: string;
  initialMonths?: string;
};

export function CablePurchase({
  initialProvider,
  initialPlan,
  initialCustomerId,
  initialMonths,
}: CablePurchaseProps) {
  const safeProvider = cableProviders.find((provider) => provider.id === initialProvider)?.id ?? "dstv";
  const initialProviderObj = cableProviderById(safeProvider);
  const safePlan =
    initialProviderObj.plans.find((plan) => plan.id === initialPlan)?.id ??
    initialProviderObj.plans.find((plan) => plan.popular)?.id ??
    initialProviderObj.plans[0].id;
  const initialMonthValue = Number(initialMonths);
  const safeMonths = (MONTH_OPTIONS as readonly number[]).includes(initialMonthValue) ? initialMonthValue : 1;
  const safeCustomer = digitsOnly(initialCustomerId ?? "");

  const { data: walletRes } = useGetWalletQuery();
  const [verifyBill] = useVerifyBillMutation();
  const [payUtilityBill, { isLoading: isPaying }] = usePayUtilityBillMutation();
  const idempotencyKey = useIdempotencyKey();
  const lockout = usePinLockout();

  const [providerId, setProviderId] = useState(safeProvider);
  const [planId, setPlanId] = useState(safePlan);
  const [months, setMonths] = useState(safeMonths);
  const [smartcard, setSmartcard] = useState(safeCustomer);
  const [verification, setVerification] = useState<BillVerification | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [pendingSavedId, setPendingSavedId] = useState<string | null>(null);
  const [sheetStep, setSheetStep] = useState<"closed" | "review" | "pin">("closed");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [successRecord, setSuccessRecord] = useState<BillHistoryRecord | null>(null);

  const verifySeq = useRef(0);
  const autoVerified = useRef(false);
  const payingRef = useRef(false);

  const provider = cableProviderById(providerId);
  const selectedPlan = cablePlanById(providerId, planId);
  const total = Number(selectedPlan.priceNgn) * months;
  const totalMoney = total.toFixed(2);
  const balance = walletRes?.data.availableBalance ? Number(walletRes.data.availableBalance) : 204678.33;
  const balanceAfter = balance - total;
  const shortfall = Math.max(0, total - balance);
  const insufficient = shortfall > 0.005;
  const watchUntil = activeUntilLabel(months);
  const isVerified = Boolean(verification && verification.customerId === smartcard);
  const canContinue = isVerified && !verifying;

  const verifyCustomer = useCallback(
    async (providerToVerify: string, customerIdToVerify: string) => {
      const digits = digitsOnly(customerIdToVerify);
      if (digits.length !== 10) {
        setVerification(null);
        setFieldError("Enter a valid 10-digit number to verify.");
        return;
      }
      const seq = verifySeq.current + 1;
      verifySeq.current = seq;
      setVerifying(true);
      setVerification(null);
      setFieldError("");
      try {
        const result = await verifyBill({
          service: "cable",
          provider: providerToVerify,
          customerId: digits,
        }).unwrap();
        if (seq !== verifySeq.current) return;
        setVerification(result.data);
      } catch (error) {
        if (seq !== verifySeq.current) return;
        const normalised = normaliseApiError(
          error,
          "We couldn't verify this smartcard number. Check it and try again.",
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
    if (safeCustomer.length !== 10) return;
    const timer = window.setTimeout(() => {
      autoVerified.current = true;
      void verifyCustomer(safeProvider, safeCustomer);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [safeCustomer, safeProvider, verifyCustomer]);

  function changeProvider(nextProviderId: string) {
    if (nextProviderId === providerId) return;
    const nextProvider = cableProviderById(nextProviderId);
    verifySeq.current += 1;
    setVerifying(false);
    setProviderId(nextProvider.id);
    setPlanId(nextProvider.plans.find((plan) => plan.popular)?.id ?? nextProvider.plans[0].id);
    setSmartcard("");
    setVerification(null);
    setFieldError("");
    setPendingSavedId(null);
    setHelpOpen(false);
    setSheetStep("closed");
    setPin("");
    setPinError("");
    idempotencyKey.renew();
  }

  function changeSmartcard(value: string) {
    verifySeq.current += 1;
    setVerifying(false);
    setSmartcard(digitsOnly(value));
    setVerification(null);
    setFieldError("");
    setPendingSavedId(null);
    setPinError("");
    idempotencyKey.renew();
  }

  function applySavedAccount(account: SavedCableAccount) {
    const savedProvider = cableProviderById(account.providerId);
    verifySeq.current += 1;
    setVerifying(false);
    setProviderId(savedProvider.id);
    if (account.providerId !== providerId) {
      setPlanId(savedProvider.plans.find((plan) => plan.popular)?.id ?? savedProvider.plans[0].id);
    }
    setSmartcard(account.customerId);
    setVerification(null);
    setFieldError("");
    setPendingSavedId(null);
    setHelpOpen(false);
    setPinError("");
    idempotencyKey.renew();
    void verifyCustomer(account.providerId, account.customerId);
  }

  function requestSavedAccount(account: SavedCableAccount) {
    const typed = digitsOnly(smartcard);
    if (typed && typed !== account.customerId) {
      setPendingSavedId(account.id);
      return;
    }
    applySavedAccount(account);
  }

  function changePlan(nextPlanId: string) {
    setPlanId(nextPlanId);
    setPinError("");
    idempotencyKey.renew();
  }

  function changeMonths(nextMonths: number) {
    setMonths(nextMonths);
    setPinError("");
    idempotencyKey.renew();
  }

  function changeVerifiedNumber() {
    verifySeq.current += 1;
    setVerifying(false);
    setVerification(null);
    setFieldError("");
    idempotencyKey.renew();
    window.setTimeout(() => document.getElementById("cable-smartcard")?.focus(), 0);
  }

  function openReview() {
    if (!canContinue) return;
    setPin("");
    setPinError("");
    setSheetStep("review");
  }

  function changePackageFromSheet() {
    setSheetStep("closed");
    window.setTimeout(() => {
      const planButton = document.getElementById(`cable-plan-${selectedPlan.id}`);
      planButton?.scrollIntoView({ block: "center" });
      planButton?.focus({ preventScroll: true });
    }, 50);
  }

  async function submitPayment() {
    if (payingRef.current || isPaying || lockout.isLocked) return;
    if (!verification) {
      setPinError("Verify your smartcard number before paying.");
      return;
    }
    if (pin.length !== PIN_LENGTH) {
      setPinError(`Enter your ${PIN_LENGTH}-digit transaction PIN.`);
      return;
    }
    if (insufficient) {
      setPinError("Your wallet balance is too low. Add funds and try again.");
      setSheetStep("review");
      return;
    }

    payingRef.current = true;
    setPinError("");
    try {
      const result = await withPin(pin, () =>
        payUtilityBill({
          idempotencyKey: idempotencyKey.get(),
          service: "cable",
          provider: provider.id,
          providerName: verification.providerName || provider.name,
          customerId: smartcard,
          customerName: verification.customerName,
          planId: selectedPlan.id,
          planName: selectedPlan.name,
          months,
          amountNgn: totalMoney,
        }).unwrap(),
      );
      lockout.reset();
      idempotencyKey.renew();
      setPin("");
      setSheetStep("closed");
      setVerification((current) => (current ? { ...current, currentPlanId: selectedPlan.id } : current));
      setSuccessRecord(utilityReceiptToHistoryRecord(result.data));
    } catch (error) {
      const normalised = normaliseApiError(
        error,
        "We couldn't confirm this payment. Check your transaction history before trying again.",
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
      } else if (normalised.code === "INSUFFICIENT_FUNDS") {
        setPinError("");
        setSheetStep("review");
      } else {
        setPinError(normalised.message);
      }
    } finally {
      payingRef.current = false;
    }
  }

  const summarySmartcard = isVerified
    ? formatCustomerId(smartcard)
    : smartcard.length > 0
      ? "Not verified"
      : "Not provided";

  return (
    <div>
      <header className="mb-4">
        <h1 className="text-xl font-bold leading-tight tracking-[-0.02em] text-navy sm:text-2xl">
          TV &amp; Cable
        </h1>
        <p className="mt-1 text-sm text-navy/70">
          Renew DStv, GOtv, StarTimes and Showmax from your NGN wallet.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
        <div className="min-w-0">
          <section aria-labelledby="cable-buy-title" className={cn(card, "p-4 sm:p-5")}>
            <div className="border-b border-navy/10 pb-4">
              <h2 id="cable-buy-title" className="text-base font-bold text-navy sm:text-lg">
                Renew your subscription
              </h2>
              <p className="mt-1 text-sm text-navy/70">
                Pick a provider, verify your smartcard, then choose a package.
              </p>
            </div>

            <div className="pt-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-navy">
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-[11px] font-bold text-brand">
                    1
                  </span>
                  Select provider
                </span>
                <span className="text-xs text-navy/70">Provider prices</span>
              </div>
              <div role="group" aria-label="Cable provider" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {cableProviders.map((item) => {
                  const active = item.id === providerId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => changeProvider(item.id)}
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
                          "grid size-9 place-items-center rounded-xl text-sm font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_6px_rgba(6,6,74,0.14)]",
                          providerTileStyles[item.id],
                        )}
                        aria-hidden="true"
                      >
                        {item.mark}
                      </span>
                      <span className="text-sm font-bold leading-none text-navy">{item.name}</span>
                      <span className="text-xs leading-none text-navy/70">{item.tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="cable-smartcard"
                  className="flex items-center gap-2 text-sm font-semibold text-navy"
                >
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-[11px] font-bold text-brand">
                    2
                  </span>
                  {provider.identifierLabel}
                </label>
                <button
                  type="button"
                  onClick={() => setHelpOpen((open) => !open)}
                  aria-expanded={helpOpen}
                  aria-controls="cable-smartcard-help"
                  className="inline-flex min-h-11 items-center gap-1 px-1 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <CircleHelp className="size-3.5" aria-hidden="true" />
                  Where do I find it?
                </button>
              </div>

              {helpOpen && (
                <p
                  id="cable-smartcard-help"
                  className="mb-2 rounded-xl border border-navy/10 bg-surface p-3 text-sm leading-6 text-navy/75"
                >
                  {provider.help} You can also find it in the {provider.name} app or on the decoder box.{" "}
                  <Link href="/support" className="font-semibold text-brand underline underline-offset-2">
                    Contact support
                  </Link>{" "}
                  if it still isn&apos;t clear.
                </p>
              )}

              <div className="mb-2.5 flex flex-wrap items-center gap-2">
                <span className="text-xs text-navy/70">Saved</span>
                {savedCableAccounts.map((account) => {
                  const selected =
                    isVerified && account.providerId === providerId && account.customerId === smartcard;
                  return (
                    <button
                      key={account.id}
                      type="button"
                      onClick={() => requestSavedAccount(account)}
                      aria-pressed={selected}
                      className={cn(
                        "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        selected
                          ? "border-brand/40 bg-brand/10 text-navy"
                          : "border-brand/20 bg-surface text-navy hover:border-brand/40",
                      )}
                    >
                      <span
                        className={cn("size-2 rounded-full", savedDotStyles[account.providerId])}
                        aria-hidden="true"
                      />
                      {account.label}
                    </button>
                  );
                })}
              </div>

              {pendingSavedId && (
                <div
                  role="alert"
                  className="mb-2 rounded-xl border border-pending/40 bg-pending/15 p-3 text-sm text-navy"
                >
                  <p className="font-semibold">Replace the number you entered?</p>
                  <p className="mt-0.5 text-navy/75">
                    {savedCableAccounts.find((account) => account.id === pendingSavedId)?.label} will replace
                    the smartcard number currently in the field.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const account = savedCableAccounts.find((item) => item.id === pendingSavedId);
                        if (account) applySavedAccount(account);
                      }}
                      className="inline-flex min-h-11 items-center rounded-control bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover"
                    >
                      Use saved card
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
                  id="cable-smartcard"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={formatCustomerId(smartcard)}
                  onChange={(event) => changeSmartcard(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      if (!isVerified) void verifyCustomer(providerId, smartcard);
                    }
                  }}
                  placeholder={provider.placeholder}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={`cable-smartcard-hint${fieldError ? " cable-smartcard-error" : ""}`}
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
                    onClick={() => void verifyCustomer(providerId, smartcard)}
                    disabled={verifying}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-65"
                  >
                    {verifying && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                    {verifying ? "Verifying…" : "Verify"}
                  </button>
                )}
              </div>
              <p id="cable-smartcard-hint" className="mt-2 text-xs leading-5 text-navy/70">
                {provider.help}
              </p>
              {fieldError && (
                <p
                  id="cable-smartcard-error"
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
                    <p className="truncate text-sm font-bold text-navy">{verification.customerName}</p>
                    <p className="truncate text-xs text-navy/70">{verification.meta ?? "Account verified"}</p>
                  </div>
                  <button
                    type="button"
                    onClick={changeVerifiedNumber}
                    className="inline-flex min-h-11 shrink-0 items-center rounded-lg px-2 text-xs font-semibold text-navy/70 transition-colors hover:bg-navy/5"
                  >
                    Change
                  </button>
                </div>
              )}
            </div>

            <div className="pt-4" id="cable-packages">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-navy">
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-[11px] font-bold text-brand">
                    3
                  </span>
                  Choose package
                </span>
                <span className="text-xs text-navy/70">Provider rates</span>
              </div>

              <div role="group" aria-label="Packages" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {provider.plans.map((plan) => {
                  const selected = plan.id === planId;
                  const current = verification?.currentPlanId === plan.id;
                  return (
                    <button
                      key={plan.id}
                      id={`cable-plan-${plan.id}`}
                      type="button"
                      onClick={() => changePlan(plan.id)}
                      aria-pressed={selected}
                      className={cn(
                        "flex min-h-[104px] flex-col gap-1 rounded-xl border bg-white p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        selected
                          ? "border-brand bg-brand/[0.045] ring-1 ring-inset ring-brand"
                          : "border-navy/15 hover:border-brand/35",
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold leading-snug text-navy">{plan.name}</span>
                        <span
                          className={cn(
                            "grid size-4 shrink-0 place-items-center rounded-full border",
                            selected ? "border-brand" : "border-navy/30",
                          )}
                          aria-hidden="true"
                        >
                          {selected && <span className="size-2 rounded-full bg-brand" />}
                        </span>
                      </span>
                      <span className="text-xs leading-5 text-navy/70">{plan.meta}</span>
                      <span className="mt-auto flex items-baseline justify-between gap-1 pt-1">
                        <span className="font-amount text-base font-bold tabular-nums text-navy">
                          {formatNaira(plan.priceNgn)}
                        </span>
                        <span className="text-xs text-navy/70">/month</span>
                      </span>
                      {(current || plan.popular) && (
                        <span className="self-start rounded-full bg-brand/10 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-brand">
                          {current ? "Your current package" : "Most popular"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 text-xs leading-5 text-navy/70">
                A different package takes effect immediately after payment.
              </p>

              <div className="mt-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-navy">Duration</span>
                  <span className="text-xs text-navy/70">Prepay at today&apos;s price</span>
                </div>
                <div role="group" aria-label="Subscription duration" className="grid grid-cols-4 gap-2">
                  {MONTH_OPTIONS.map((option) => {
                    const selected = option === months;
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => changeMonths(option)}
                        aria-pressed={selected}
                        className={cn(
                          "inline-flex min-h-11 items-center justify-center rounded-xl border px-1 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                          selected
                            ? "border-brand bg-brand/10 text-brand"
                            : "border-navy/15 bg-surface text-navy hover:border-brand/35",
                        )}
                      >
                        {option === 1 ? "1 month" : `${option} months`}
                      </button>
                    );
                  })}
                </div>
                <p className="mt-2 text-xs leading-5 text-navy/70">
                  Renews for {durationLabel(months)}; active until{" "}
                  <span className="font-semibold text-navy">{watchUntil}</span>.
                </p>
              </div>
            </div>

            <div aria-live="polite" className="mt-4 rounded-xl border border-navy/10 bg-surface p-3.5">
              <div className="flex items-center justify-between gap-3 py-0.5 text-sm">
                <span className="text-navy/70">Package</span>
                <span className="text-right font-semibold text-navy">
                  {provider.name} {selectedPlan.name}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-0.5 text-sm">
                <span className="text-navy/70">Smartcard</span>
                <span
                  className={cn(
                    "text-right font-semibold",
                    isVerified ? "font-amount tabular-nums text-navy" : "text-danger-strong",
                  )}
                >
                  {summarySmartcard}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-0.5 text-sm">
                <span className="text-navy/70">Duration</span>
                <span className="text-right font-semibold text-navy">{durationLabel(months)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 py-0.5 text-sm">
                <span className="text-navy/70">Active until</span>
                <span className="text-right font-semibold text-navy">{watchUntil}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 border-t border-navy/10 py-1.5 text-sm">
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
                  {insufficient ? `${formatNaira(shortfall.toFixed(2))} short` : formatNaira(balanceAfter.toFixed(2))}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 border-t border-navy/10 pt-2.5">
                <span className="text-sm font-semibold text-navy">Total to pay</span>
                <span className="font-amount text-xl font-bold tabular-nums text-navy">
                  {formatNaira(totalMoney)}
                </span>
              </div>
            </div>

            {insufficient && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-danger/25 bg-danger/10 p-3 text-sm text-navy"
              >
                <p className="font-semibold">
                  Your wallet is {formatNaira(shortfall.toFixed(2))} short for this renewal.
                </p>
                <p className="mt-0.5 text-navy/75">
                  Add funds to your NGN wallet or choose a cheaper package. You will see the exact shortfall
                  before paying.
                </p>
                <Link
                  href="/wallet"
                  className="mt-1 inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-2"
                >
                  Fund NGN wallet
                </Link>
              </div>
            )}

            <button
              type="button"
              onClick={openReview}
              disabled={!canContinue}
              aria-describedby={!isVerified ? "cable-verify-hint" : undefined}
              className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LockKeyhole className="size-4" aria-hidden="true" />
              Continue to payment
              <span className="border-l border-white/30 pl-2.5 font-amount tabular-nums">
                {formatNaira(totalMoney)}
              </span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
            {!isVerified && (
              <p id="cable-verify-hint" className="mt-2 text-center text-sm text-navy/70">
                Verify your smartcard number to continue.
              </p>
            )}
            <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-xs text-navy/70">
              <ShieldCheck className="size-3.5 text-success-strong" aria-hidden="true" />
              Confirmed with your 6-digit transaction PIN.
            </p>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <PurchaseWalletCard />
          <BillHistoryCard title="Recent renewals" service="cable" limit={3} />
          <PurchaseHelpCard
            subtitle="Support is available 24/7 for failed or delayed activations."
            items={[
              { icon: ShieldCheck, label: "Smartcard details confirmed before payment" },
              { icon: LockKeyhole, label: "Encrypted wallet payment" },
              { icon: Check, label: "Renewal receipt saved to your history" },
            ]}
          />
        </div>
      </div>

      <Sheet
        open={sheetStep !== "closed"}
        onClose={() => {
          if (isPaying) return;
          setSheetStep("closed");
          setPin("");
          setPinError("");
        }}
        title={sheetStep === "pin" ? "Enter transaction PIN" : "Confirm renewal"}
        onBack={
          sheetStep === "pin"
            ? () => {
                setSheetStep("review");
                setPin("");
                setPinError("");
              }
            : undefined
        }
        backLabel="Back to renewal details"
        preventClose={isPaying}
      >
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
                  { label: "Provider", value: provider.name },
                  { label: "Package", value: selectedPlan.name },
                  { label: "Smartcard", value: formatCustomerId(smartcard) },
                  { label: "Account name", value: verification?.customerName ?? "—" },
                  { label: "Duration", value: durationLabel(months) },
                  { label: "Active until", value: watchUntil },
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
                  Add {formatNaira(shortfall.toFixed(2))} to your NGN wallet to pay this renewal.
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
                    Fund NGN wallet (add {formatNaira(shortfall.toFixed(2))})
                  </Link>
                  <button
                    type="button"
                    onClick={changePackageFromSheet}
                    className="inline-flex min-h-11 items-center justify-center rounded-control border border-navy/15 bg-white px-4 text-sm font-semibold text-navy transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    Change package
                  </button>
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
                Proceed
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
              Pay <strong className="font-amount font-bold text-navy">{formatNaira(totalMoney)}</strong> for{" "}
              <strong className="font-semibold text-navy">
                {provider.name} {selectedPlan.name}
              </strong>
              .
              <br />
              Smartcard{" "}
              <strong className="font-amount font-semibold text-navy">{formatCustomerId(smartcard)}</strong>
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
