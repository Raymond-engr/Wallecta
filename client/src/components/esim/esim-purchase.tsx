"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CircleHelp,
  Globe,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { PinPad } from "@/components/app/pin-pad";
import { Sheet } from "@/components/app/sheet";
import { DetailList } from "@/components/bills/detail-list";
import { PurchaseHelpCard } from "@/components/bills/help-card";
import { PurchaseWalletCard } from "@/components/bills/wallet-card";
import { normaliseApiError } from "@/lib/api-error";
import {
  computeEsimTopupExpiry,
  esimCatalog,
  esimDestinationByCode,
  esimDestinationById,
  formatEsimDataLabel,
  formatEsimDate,
  formatEsimPrice,
  popularEsimDestinations,
} from "@/lib/esim-catalog";
import { useIdempotencyKey } from "@/lib/idempotency";
import { formatNaira } from "@/lib/money";
import { isInvalidPinError, usePinLockout } from "@/lib/pin-lockout";
import { withPin } from "@/lib/pin-vault";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetWalletQuery } from "@/store/api/walletApi";
import { usePurchaseEsimMutation, useTopupEsimMutation } from "@/store/api/servicesApi";
import type {
  EsimActivation,
  EsimDestination,
  EsimOrderRecord,
  EsimPlan,
  EsimTopupReceipt,
} from "@/types/api/esim";
import { EsimActivationPanel } from "./esim-activation-panel";
import { EsimDestinationSheet } from "./esim-destination-sheet";
import { EsimHistoryCard } from "./esim-history-card";

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const COMPAT_KEY = "wallecta-esim-compat";
const ESIM_PIN_LENGTH = 4;

const DESTINATION_GRADIENTS: Record<string, string> = {
  us: "bg-gradient-to-br from-[#1f6feb] to-[#0b3a9e]",
  gb: "bg-gradient-to-br from-[#dc2626] to-[#7f1d1d]",
  ae: "bg-gradient-to-br from-[#16a34a] to-[#0b6b35]",
  ca: "bg-gradient-to-br from-[#dc2626] to-[#991b1b]",
};

type InstallData = {
  destinationName: string;
  dataLabel: string;
  validityDays: number;
  reference: string;
  dateLabel: string;
  amountNgn: string;
  activation: EsimActivation;
};

type SheetStep =
  | "closed"
  | "review"
  | "pin"
  | "install"
  | "topup"
  | "topupPin"
  | "topupDone";

function resolveInitialDestination(initial?: string): EsimDestination {
  if (!initial) return esimDestinationById("us");
  return esimDestinationByCode(initial) ?? esimDestinationById("us");
}

function resolveInitialPlan(destination: EsimDestination, initial?: string): EsimPlan {
  const match = initial ? destination.plans.find((plan) => plan.id === initial) : undefined;
  return match ?? destination.plans.find((plan) => plan.popular) ?? destination.plans[0];
}

function topupAddonsFor(order: EsimOrderRecord): EsimPlan[] {
  const destination =
    esimDestinationByCode(order.destinationId) ??
    esimDestinationByCode(order.destinationCode) ??
    esimDestinationById(order.destinationId);
  return destination.plans.filter((plan) => plan.dataGb <= 5);
}

function defaultTopupPlanId(order: EsimOrderRecord): string {
  const addons = topupAddonsFor(order);
  const match = addons.find((plan) => plan.validityDays === order.validityDays) ?? addons[0];
  return match?.id ?? "";
}

function joinList(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

type EsimPurchaseProps = {
  initialDestination?: string;
  initialPlan?: string;
  initialEmail?: string;
};

export function EsimPurchase({ initialDestination, initialPlan, initialEmail }: EsimPurchaseProps) {
  const initialDest = resolveInitialDestination(initialDestination);
  const initialPlanSelection = resolveInitialPlan(initialDest, initialPlan);

  const { data: walletRes } = useGetWalletQuery();
  const [purchaseEsim, { isLoading: isPurchasing }] = usePurchaseEsimMutation();
  const [topupEsim, { isLoading: isToppingUp }] = useTopupEsimMutation();
  const idempotencyKey = useIdempotencyKey();
  const lockout = usePinLockout();

  const [destinationId, setDestinationId] = useState(initialDest.id);
  const [planId, setPlanId] = useState(initialPlanSelection.id);
  const [email, setEmail] = useState(initialEmail ?? "");
  const [phoneUnlocked, setPhoneUnlocked] = useState(false);
  const [esimSupported, setEsimSupported] = useState(false);
  const [compatHydrated, setCompatHydrated] = useState(false);
  const [compatTouched, setCompatTouched] = useState(false);
  const [checkHelpOpen, setCheckHelpOpen] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [destinationSheetOpen, setDestinationSheetOpen] = useState(false);
  const [retryNotice, setRetryNotice] = useState("");

  const [sheetStep, setSheetStep] = useState<SheetStep>("closed");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [installData, setInstallData] = useState<InstallData | null>(null);
  const [topupOrder, setTopupOrder] = useState<EsimOrderRecord | null>(null);
  const [topupPlanId, setTopupPlanId] = useState("");
  const [topupReceipt, setTopupReceipt] = useState<EsimTopupReceipt | null>(null);

  const purchasingRef = useRef(false);
  const toppingRef = useRef(false);
  const buyHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const stepFocusRef = useRef<HTMLDivElement | null>(null);

  const selectedDestination =
    esimDestinationByCode(destinationId) ?? esimDestinationById("us");
  const selectedPlan =
    selectedDestination.plans.find((plan) => plan.id === planId) ?? selectedDestination.plans[0];
  const planPrice = Number(selectedPlan.priceNgn);
  const balance = walletRes?.data.availableBalance
    ? Number(walletRes.data.availableBalance)
    : 204678.33;
  const balanceAfter = balance - planPrice;
  const shortfall = Math.max(0, planPrice - balance);
  const insufficient = shortfall > 0.005;

  const trimmedEmail = email.trim();
  const isEmailValid = EMAIL_RE.test(trimmedEmail) && !/[<>]/.test(trimmedEmail);
  const emailError =
    trimmedEmail === ""
      ? "Enter your email address to receive your eSIM."
      : !isEmailValid
        ? "Enter a valid email address, like name@example.com."
        : "";
  const showEmailError = Boolean(emailError) && emailTouched;
  const showCompatErrors = compatTouched;

  const missingReasons: string[] = [];
  if (!phoneUnlocked) missingReasons.push("confirm your phone is unlocked");
  if (!esimSupported) missingReasons.push("confirm your phone supports eSIM");
  if (!isEmailValid) missingReasons.push("enter a valid email address");
  const canContinue = missingReasons.length === 0;

  const busy = isPurchasing || isToppingUp;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        if (window.sessionStorage.getItem(COMPAT_KEY) === "1") {
          setPhoneUnlocked(true);
          setEsimSupported(true);
        }
      } catch {
        /* session storage unavailable — start unchecked */
      }
      setCompatHydrated(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!compatHydrated) return;
    try {
      if (phoneUnlocked && esimSupported) {
        window.sessionStorage.setItem(COMPAT_KEY, "1");
      } else {
        window.sessionStorage.removeItem(COMPAT_KEY);
      }
    } catch {
      /* storage unavailable — session state still applies */
    }
  }, [compatHydrated, phoneUnlocked, esimSupported]);

  useEffect(() => {
    if (sheetStep === "closed" || sheetStep === "pin" || sheetStep === "topupPin") return;
    const timer = window.setTimeout(() => {
      stepFocusRef.current?.focus({ preventScroll: true });
    }, 0);
    return () => window.clearTimeout(timer);
  }, [sheetStep]);

  function changeDestination(destination: EsimDestination) {
    if (destination.id === destinationId) return;
    const nextPlan =
      destination.plans.find((plan) => plan.popular) ?? destination.plans[0];
    setDestinationId(destination.id);
    setPlanId(nextPlan.id);
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
  }

  function changePlan(nextPlanId: string) {
    setPlanId(nextPlanId);
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
  }

  function changeEmail(value: string) {
    setEmail(value);
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
  }

  function focusBuy() {
    setSheetStep("closed");
    setPin("");
    setPinError("");
    window.setTimeout(() => {
      buyHeadingRef.current?.scrollIntoView({ block: "start" });
      buyHeadingRef.current?.focus({ preventScroll: true });
    }, 0);
  }

  function openReview() {
    if (!canContinue) return;
    setPin("");
    setPinError("");
    setSheetStep("review");
  }

  function closeSheet() {
    if (busy) return;
    const leaving = sheetStep;
    setSheetStep("closed");
    setPin("");
    setPinError("");
    if (leaving === "install") setInstallData(null);
    if (leaving === "topup" || leaving === "topupPin" || leaving === "topupDone") {
      setTopupOrder(null);
      setTopupReceipt(null);
    }
  }

  async function submitPurchase() {
    if (purchasingRef.current || isPurchasing || lockout.isLocked) return;
    if (pin.length !== ESIM_PIN_LENGTH) {
      setPinError(`Enter your ${ESIM_PIN_LENGTH}-digit transaction PIN.`);
      return;
    }
    if (insufficient) {
      setPinError("");
      setSheetStep("review");
      return;
    }
    purchasingRef.current = true;
    setPinError("");
    try {
      const result = await withPin(pin, () =>
        purchaseEsim({
          idempotencyKey: idempotencyKey.get(),
          destinationId: selectedDestination.id,
          planId: selectedPlan.id,
          email: trimmedEmail,
        }).unwrap(),
      );
      lockout.reset();
      idempotencyKey.renew();
      setPin("");
      const receipt = result.data;
      setInstallData({
        destinationName: receipt.order.destinationName,
        dataLabel: receipt.order.dataLabel,
        validityDays: receipt.order.validityDays,
        reference: receipt.reference,
        dateLabel: receipt.dateLabel,
        amountNgn: receipt.amountNgn,
        activation: receipt.activation,
      });
      setSheetStep("install");
    } catch (error) {
      const normalised = normaliseApiError(
        error,
        "We couldn't complete your eSIM purchase. Check your transaction history before trying again.",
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
      purchasingRef.current = false;
    }
  }

  function openTopup(order: EsimOrderRecord) {
    setTopupOrder(order);
    setTopupPlanId(defaultTopupPlanId(order));
    setTopupReceipt(null);
    setPin("");
    setPinError("");
    setSheetStep("topup");
  }

  function openInstall(order: EsimOrderRecord) {
    if (!order.activation) return;
    setInstallData({
      destinationName: order.destinationName,
      dataLabel: order.dataLabel,
      validityDays: order.validityDays,
      reference: order.reference,
      dateLabel: order.dateLabel,
      amountNgn: order.amountNgn,
      activation: order.activation,
    });
    setPin("");
    setPinError("");
    setSheetStep("install");
  }

  function retryOrder(order: EsimOrderRecord) {
    const destination =
      esimDestinationByCode(order.destinationId) ??
      esimDestinationByCode(order.destinationCode) ??
      esimDestinationById("us");
    const plan =
      destination.plans.find((item) => item.id === order.planId) ??
      destination.plans.find((item) => item.popular) ??
      destination.plans[0];
    setDestinationId(destination.id);
    setPlanId(plan.id);
    setEmail(order.email);
    setEmailTouched(false);
    setCompatTouched(false);
    setRetryNotice(
      "Retry details loaded from your refunded eSIM order. Check them and continue.",
    );
    setSheetStep("closed");
    setTopupOrder(null);
    setTopupReceipt(null);
    setPin("");
    setPinError("");
    idempotencyKey.renew();
    window.setTimeout(() => {
      buyHeadingRef.current?.scrollIntoView({ block: "start" });
      buyHeadingRef.current?.focus({ preventScroll: true });
    }, 0);
  }

  const topupDestination = topupOrder
    ? esimDestinationByCode(topupOrder.destinationId) ??
      esimDestinationByCode(topupOrder.destinationCode) ??
      esimDestinationById(topupOrder.destinationId)
    : null;
  const topupAddons = useMemo(
    () => (topupOrder ? topupAddonsFor(topupOrder) : []),
    [topupOrder],
  );
  const topupPlan = topupAddons.find((plan) => plan.id === topupPlanId) ?? topupAddons[0];
  const topupPrice = topupPlan ? Number(topupPlan.priceNgn) : 0;
  const topupShortfall = Math.max(0, topupPrice - balance);
  const topupInsufficient = topupShortfall > 0.005;
  const topupNewTotalGb = topupOrder && topupPlan ? topupOrder.dataGb + topupPlan.dataGb : 0;
  const topupNewExpiry =
    topupOrder && topupPlan
      ? formatEsimDate(computeEsimTopupExpiry(topupOrder.expiresAt, topupPlan.validityDays))
      : "—";

  const sheetTitle =
    sheetStep === "pin" || sheetStep === "topupPin"
      ? "Enter transaction PIN"
      : sheetStep === "review"
        ? "Confirm purchase"
        : sheetStep === "install"
          ? "eSIM ready to install"
          : sheetStep === "topup"
            ? "Top up eSIM"
            : sheetStep === "topupDone"
              ? "Top-up complete"
              : "";

  async function submitTopup() {
    if (toppingRef.current || isToppingUp || lockout.isLocked) return;
    if (!topupOrder || !topupPlan) return;
    if (pin.length !== ESIM_PIN_LENGTH) {
      setPinError(`Enter your ${ESIM_PIN_LENGTH}-digit transaction PIN.`);
      return;
    }
    if (topupInsufficient) {
      setPinError("");
      setSheetStep("topup");
      return;
    }
    toppingRef.current = true;
    setPinError("");
    try {
      const result = await withPin(pin, () =>
        topupEsim({
          idempotencyKey: idempotencyKey.get(),
          orderId: topupOrder.id,
          planId: topupPlan.id,
        }).unwrap(),
      );
      lockout.reset();
      idempotencyKey.renew();
      setPin("");
      setTopupReceipt(result.data);
      setSheetStep("topupDone");
    } catch (error) {
      const normalised = normaliseApiError(
        error,
        "We couldn't complete this top-up. Check your transaction history before trying again.",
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
        setSheetStep("topup");
      } else {
        setPinError(normalised.message);
      }
    } finally {
      toppingRef.current = false;
    }
  }

  const continueHint = canContinue
    ? ""
    : `To continue, ${joinList(missingReasons)}.`;

  return (
    <div>
      <header className="mb-4">
        <h1 className="text-xl font-bold leading-tight tracking-[-0.02em] text-navy sm:text-2xl">
          Travel eSIMs
        </h1>
        <p className="mt-1 text-sm leading-6 text-navy/70">
          Stay connected abroad with instant eSIM data. Pay from your NGN wallet and install with a QR
          code.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
        <div className="min-w-0">
          <section
            id="esim-buy"
            aria-labelledby="esim-buy-title"
            className={cn(card, "p-4 sm:p-5")}
          >
            <div className="border-b border-navy/10 pb-4">
              <h2
                id="esim-buy-title"
                ref={buyHeadingRef}
                tabIndex={-1}
                className="text-base font-bold text-navy outline-none sm:text-lg"
              >
                Buy a travel eSIM
              </h2>
              <p className="mt-1 text-sm leading-6 text-navy/70">
                Pick a destination and plan, confirm your phone is ready, and tell us where to send your
                QR code.
              </p>
            </div>

            {retryNotice && (
              <p
                role="status"
                className="mt-4 rounded-xl border border-brand/25 bg-brand/[0.06] px-3 py-2.5 text-sm leading-6 text-navy"
              >
                {retryNotice}
              </p>
            )}

            <div className="pt-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-navy">
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-xs font-bold text-brand">
                    1
                  </span>
                  Where are you travelling?
                </span>
                <button
                  type="button"
                  onClick={() => setDestinationSheetOpen(true)}
                  aria-haspopup="dialog"
                  className="inline-flex min-h-11 items-center gap-1 px-1 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  38+ destinations · Browse all {esimCatalog.length}
                </button>
              </div>

              <div
                role="group"
                aria-label="Popular destinations"
                className="grid grid-cols-2 gap-2 sm:grid-cols-4"
              >
                {popularEsimDestinations.map((destination) => {
                  const active = destination.id === destinationId;
                  const firstPlan = destination.plans[0];
                  return (
                    <button
                      key={destination.id}
                      type="button"
                      onClick={() => changeDestination(destination)}
                      aria-pressed={active}
                      aria-label={`${destination.name}, from ${formatEsimPrice(firstPlan.priceNgn)}`}
                      className={cn(
                        "flex min-h-[92px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        active
                          ? "border-brand bg-brand/[0.06] shadow-[0_2px_10px_rgba(47,47,228,0.12)]"
                          : "border-navy/15 bg-surface hover:border-brand/35",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-9 place-items-center rounded-xl font-amount text-xs font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_6px_rgba(6,6,74,0.14)]",
                          DESTINATION_GRADIENTS[destination.id] ??
                            "bg-gradient-to-br from-brand to-[#14146e]",
                        )}
                        aria-hidden="true"
                      >
                        {destination.code}
                      </span>
                      <span className="break-words text-center text-xs font-bold leading-tight text-navy sm:text-sm">
                        {destination.name}
                      </span>
                      <span className="text-center text-xs leading-tight text-navy/70">
                        From {formatEsimPrice(firstPlan.priceNgn)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4">
              <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-navy">
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-xs font-bold text-brand">
                    2
                  </span>
                  Choose a data plan
                </span>
                <span className="text-xs text-navy/70">Prices in NGN · {selectedDestination.name}</span>
              </div>

              <div role="group" aria-label="Data plans" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {selectedDestination.plans.map((plan) => {
                  const active = plan.id === selectedPlan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => changePlan(plan.id)}
                      aria-pressed={active}
                      className={cn(
                        "relative flex min-h-[84px] min-w-0 flex-col items-start justify-center gap-0.5 rounded-xl border p-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        active
                          ? "border-brand bg-brand/[0.06] shadow-[0_2px_10px_rgba(47,47,228,0.12)]"
                          : "border-navy/15 bg-surface hover:border-brand/35",
                      )}
                    >
                      {plan.popular && (
                        <span className="mb-0.5 inline-block rounded-full bg-brand px-2 py-0.5 text-xs font-semibold leading-none text-white">
                          Popular
                        </span>
                      )}
                      <span className="text-sm font-bold leading-tight text-navy">{plan.dataLabel}</span>
                      <span className="text-xs leading-tight text-navy/70">
                        {plan.validityDays} days
                      </span>
                      <span className="font-amount text-sm font-bold tabular-nums text-navy">
                        {formatEsimPrice(plan.priceNgn)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-navy">
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-xs font-bold text-brand">
                    3
                  </span>
                  Before you buy
                </span>
                <button
                  type="button"
                  onClick={() => setCheckHelpOpen((open) => !open)}
                  aria-expanded={checkHelpOpen}
                  aria-controls="esim-check-help"
                  className="inline-flex min-h-11 items-center gap-1 px-1 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <CircleHelp className="size-3.5" aria-hidden="true" />
                  How to check
                </button>
              </div>

              {checkHelpOpen && (
                <p
                  id="esim-check-help"
                  className="mb-2 rounded-xl border border-navy/10 bg-surface p-3 text-sm leading-6 text-navy/75"
                >
                  <span className="font-semibold text-navy">iPhone:</span> Settings → General → About and
                  look for EID or Digital SIM.{" "}
                  <span className="font-semibold text-navy">Android:</span> dial *#06# and look for EID, or
                  open Settings → Network → SIMs. Your phone must also be carrier-unlocked.{" "}
                  <Link href="/support" className="font-semibold text-brand underline underline-offset-2">
                    Contact support
                  </Link>{" "}
                  if you&apos;re not sure.
                </p>
              )}

              <div className="flex flex-col gap-2">
                <label
                  htmlFor="esim-compat-unlocked"
                  className={cn(
                    "flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15",
                    showCompatErrors && !phoneUnlocked
                      ? "border-danger/50 bg-danger/[0.04]"
                      : "border-navy/15 bg-white",
                  )}
                >
                  <input
                    id="esim-compat-unlocked"
                    type="checkbox"
                    checked={phoneUnlocked}
                    onChange={(event) => {
                      setPhoneUnlocked(event.target.checked);
                      setPinError("");
                      idempotencyKey.renew();
                    }}
                    onBlur={() => setCompatTouched(true)}
                    aria-invalid={showCompatErrors && !phoneUnlocked}
                    aria-describedby={
                      showCompatErrors && !phoneUnlocked ? "esim-compat-unlocked-error" : undefined
                    }
                    className="mt-0.5 size-5 shrink-0 accent-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-navy">My phone is unlocked</span>
                      <span className="rounded-full bg-navy/10 px-2 py-0.5 text-xs font-semibold leading-none text-navy/75">
                        Required
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-navy/70">
                      It isn&apos;t tied to a carrier or under contract.
                    </span>
                    {showCompatErrors && !phoneUnlocked && (
                      <span
                        id="esim-compat-unlocked-error"
                        role="alert"
                        className="mt-1 block text-xs font-semibold leading-5 text-danger-strong"
                      >
                        Confirm your phone is unlocked to buy an eSIM.
                      </span>
                    )}
                  </span>
                </label>

                <label
                  htmlFor="esim-compat-supported"
                  className={cn(
                    "flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15",
                    showCompatErrors && !esimSupported
                      ? "border-danger/50 bg-danger/[0.04]"
                      : "border-navy/15 bg-white",
                  )}
                >
                  <input
                    id="esim-compat-supported"
                    type="checkbox"
                    checked={esimSupported}
                    onChange={(event) => {
                      setEsimSupported(event.target.checked);
                      setPinError("");
                      idempotencyKey.renew();
                    }}
                    onBlur={() => setCompatTouched(true)}
                    aria-invalid={showCompatErrors && !esimSupported}
                    aria-describedby={
                      showCompatErrors && !esimSupported ? "esim-compat-supported-error" : undefined
                    }
                    className="mt-0.5 size-5 shrink-0 accent-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-navy">My phone supports eSIM</span>
                      <span className="rounded-full bg-navy/10 px-2 py-0.5 text-xs font-semibold leading-none text-navy/75">
                        Required
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs leading-5 text-navy/70">
                      Most phones from 2018 onward do — iPhone XS/XR and newer, Samsung S20 and newer.
                    </span>
                    {showCompatErrors && !esimSupported && (
                      <span
                        id="esim-compat-supported-error"
                        role="alert"
                        className="mt-1 block text-xs font-semibold leading-5 text-danger-strong"
                      >
                        Confirm your phone supports eSIM to buy an eSIM.
                      </span>
                    )}
                  </span>
                </label>
              </div>
            </div>

            <div className="pt-4">
              <label
                htmlFor="esim-email"
                className="mb-2 flex items-center gap-2 text-sm font-semibold text-navy"
              >
                <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-xs font-bold text-brand">
                  4
                </span>
                Where should we send your eSIM?
              </label>
              <div
                className={cn(
                  "flex items-center gap-2 rounded-control border bg-white px-3 transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15",
                  showEmailError ? "border-danger/60" : "border-navy/30",
                )}
              >
                <Mail className="size-4 shrink-0 text-navy/60" aria-hidden="true" />
                <input
                  id="esim-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => changeEmail(event.target.value)}
                  onBlur={() => setEmailTouched(true)}
                  placeholder="name@example.com"
                  aria-invalid={showEmailError}
                  aria-describedby={`esim-email-hint${showEmailError ? " esim-email-error" : ""}`}
                  className="h-11 min-w-0 flex-1 bg-transparent text-base text-navy outline-none placeholder:text-navy/50 sm:text-sm"
                />
              </div>
              <p id="esim-email-hint" className="mt-2 text-xs leading-5 text-navy/70">
                We&apos;ll send your QR code and activation details here after payment.
              </p>
              {showEmailError && (
                <p id="esim-email-error" role="alert" className="mt-1 text-sm font-semibold text-danger-strong">
                  {emailError}
                </p>
              )}
            </div>

            {insufficient && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-danger/25 bg-danger/10 p-3 text-sm text-navy"
              >
                <p className="font-semibold">
                  Your wallet is {formatNaira(shortfall.toFixed(2))} short for this plan.
                </p>
                <p className="mt-0.5 leading-6 text-navy/75">
                  Top up your NGN wallet or choose a cheaper plan. You will see the exact shortfall before
                  paying.
                </p>
                <Link
                  href="/wallet"
                  className="mt-1 inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-2"
                >
                  Top up NGN wallet
                </Link>
              </div>
            )}

            <p className="sr-only" aria-live="polite">
              {selectedDestination.name}, {selectedPlan.dataLabel} for {selectedPlan.validityDays} days,{" "}
              {formatEsimPrice(selectedPlan.priceNgn)}
            </p>

            <div className="sticky bottom-[70px] z-20 -mx-4 mt-4 border-t border-navy/10 bg-canvas/95 px-4 py-3 backdrop-blur sm:-mx-5 sm:px-5 lg:bottom-0">
              <p className="min-w-0 break-words text-xs leading-5 text-navy/70">
                {selectedDestination.name} · <span className="font-semibold text-navy">{selectedPlan.dataLabel}</span>{" "}
                · {selectedPlan.validityDays} days
              </p>
              <p className="mt-0.5 text-xs leading-5 text-navy/70">
                NGN Wallet {formatNaira(balance.toFixed(2))} → after{" "}
                <span
                  className={cn(
                    "font-amount font-semibold tabular-nums",
                    insufficient ? "text-danger-strong" : "text-navy",
                  )}
                >
                  {insufficient ? `${formatNaira(shortfall.toFixed(2))} short` : formatNaira(balanceAfter.toFixed(2))}
                </span>
              </p>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs text-navy/70">Total to pay</p>
                  <p className="font-amount text-xl font-bold tabular-nums text-navy">
                    {formatEsimPrice(selectedPlan.priceNgn)}
                  </p>
                </div>
                <button
                  type="button"
                  id="continueBtn"
                  onClick={openReview}
                  disabled={!canContinue}
                  aria-describedby={!canContinue ? "esim-continue-hint" : undefined}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-[240px]"
                >
                  <LockKeyhole className="size-4" aria-hidden="true" />
                  Buy eSIM
                  <span className="border-l border-white/30 pl-2.5 font-amount tabular-nums">
                    {formatEsimPrice(selectedPlan.priceNgn)}
                  </span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </div>
              {!canContinue && (
                <p id="esim-continue-hint" className="mt-1 text-xs leading-5 text-navy/70">
                  {continueHint}
                </p>
              )}
              <p className="mt-2 text-center text-xs leading-5 text-navy/70">
                Secured with your 4-digit PIN · QR code appears right after payment
              </p>
            </div>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <PurchaseWalletCard
            bonusNote="kept separate and not used for eSIM payments."
          />
          <EsimHistoryCard
            onInstall={openInstall}
            onTopup={openTopup}
            onRetry={retryOrder}
          />
          <PurchaseHelpCard
            subtitle="We're online 24/7 for activation or installation issues."
            items={[
              { icon: ShieldCheck, label: "QR code issued immediately after payment" },
              { icon: Smartphone, label: "Works on eSIM-ready unlocked phones" },
            ]}
          />
        </div>
      </div>

      <EsimDestinationSheet
        open={destinationSheetOpen}
        onClose={() => setDestinationSheetOpen(false)}
        selectedId={destinationId}
        onSelect={changeDestination}
      />

      <Sheet
        open={sheetStep !== "closed"}
        onClose={closeSheet}
        title={sheetTitle}
        onBack={
          sheetStep === "pin"
            ? () => {
                setSheetStep("review");
                setPin("");
                setPinError("");
              }
            : sheetStep === "topupPin"
              ? () => {
                  setSheetStep("topup");
                  setPin("");
                  setPinError("");
                }
              : undefined
        }
        backLabel={sheetStep === "topupPin" ? "Back to top-up options" : "Back to purchase details"}
        preventClose={busy}
      >
        <div ref={stepFocusRef} tabIndex={-1} className="outline-none">
          {sheetStep === "review" && (
            <div>
              <div className="rounded-2xl border border-navy/10 bg-surface p-4 text-center">
                <p className="text-xs font-medium text-navy/70">Amount to pay</p>
                <p className="mt-1 font-amount text-[26px] font-bold tabular-nums text-navy">
                  {formatEsimPrice(selectedPlan.priceNgn)}
                </p>
              </div>

              <div className="mt-4">
                <DetailList
                  rows={[
                    { label: "Destination", value: selectedDestination.name },
                    {
                      label: "Data plan",
                      value: `${selectedPlan.dataLabel} · ${selectedPlan.validityDays} days`,
                    },
                    { label: "Delivery email", value: trimmedEmail },
                    { label: "Phone check", value: "Unlocked · eSIM supported" },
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

              <div className="mt-2 flex flex-wrap gap-x-4">
                <button
                  type="button"
                  onClick={focusBuy}
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Edit details
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSheetStep("closed");
                    setPin("");
                    setPinError("");
                    window.setTimeout(() => setDestinationSheetOpen(true), 50);
                  }}
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Change destination
                </button>
              </div>

              {insufficient ? (
                <div
                  role="alert"
                  className="mt-2 rounded-xl border border-danger/25 bg-danger/10 p-3 text-sm text-navy"
                >
                  <p className="font-semibold">
                    Add {formatNaira(shortfall.toFixed(2))} to your NGN wallet to buy this plan.
                  </p>
                  <p className="mt-0.5 leading-6 text-navy/75">
                    Your current balance is {formatNaira(balance.toFixed(2))}. You have not been charged.
                  </p>
                  <Link
                    href="/wallet"
                    onClick={() => setSheetStep("closed")}
                    className="mt-2 inline-flex min-h-12 w-full items-center justify-center rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    Top up NGN wallet (add {formatNaira(shortfall.toFixed(2))})
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setPin("");
                    setPinError("");
                    setSheetStep("pin");
                  }}
                  className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <LockKeyhole className="size-4" aria-hidden="true" />
                  Continue to PIN
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              )}
              <p className="mt-2 text-center text-xs leading-5 text-navy/70">
                You won&apos;t be charged until you confirm with your PIN.
              </p>
            </div>
          )}

          {sheetStep === "pin" && (
            <div>
              <div className="rounded-2xl border border-navy/10 bg-surface px-4 py-3 text-center">
                <p className="text-xs text-navy/70">Paying from NGN Wallet</p>
                <p className="mt-0.5 font-amount text-2xl font-bold tabular-nums text-navy">
                  {formatEsimPrice(selectedPlan.priceNgn)}
                </p>
                <p className="mt-0.5 text-xs leading-5 text-navy/70">
                  {selectedDestination.name} · {selectedPlan.dataLabel} · {selectedPlan.validityDays} days
                </p>
              </div>
              <div className="mt-4">
                <PinPad
                  value={pin}
                  onChange={(next) => {
                    setPin(next);
                    setPinError("");
                  }}
                  onSubmit={() => void submitPurchase()}
                  isSubmitting={isPurchasing}
                  error={pinError}
                  locked={lockout.isLocked}
                  lockRemainingLabel={lockout.remainingLabel}
                  submitLabel="Pay & issue eSIM"
                  submittingLabel="Issuing your eSIM…"
                  submitAmount={formatEsimPrice(selectedPlan.priceNgn)}
                  length={ESIM_PIN_LENGTH}
                />
              </div>
            </div>
          )}

          {sheetStep === "install" && installData && (
            <EsimActivationPanel
              destinationName={installData.destinationName}
              dataLabel={installData.dataLabel}
              validityDays={installData.validityDays}
              reference={installData.reference}
              dateLabel={installData.dateLabel}
              amountNgn={installData.amountNgn}
              activation={installData.activation}
              onDone={closeSheet}
            />
          )}

          {sheetStep === "topup" && topupOrder && topupDestination && (
            <div>
              <div className="rounded-2xl border border-navy/10 bg-surface p-3.5">
                <p className="flex items-center gap-2 text-sm font-bold text-navy">
                  <Globe className="size-4 text-brand" aria-hidden="true" />
                  {topupDestination.name}
                </p>
                <p className="mt-1 text-xs leading-5 text-navy/70">
                  Current plan: {topupOrder.dataLabel} · {topupOrder.validityDays} days ·{" "}
                  {topupOrder.activeUntilLabel}
                </p>
              </div>

              <fieldset className="mt-4">
                <legend className="text-sm font-semibold text-navy">Choose a top-up add-on</legend>
                <div role="radiogroup" aria-label="Top-up add-on" className="mt-2 flex flex-col gap-2">
                  {topupAddons.map((plan) => {
                    const active = plan.id === topupPlan?.id;
                    return (
                      <button
                        key={plan.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setTopupPlanId(plan.id);
                          setPinError("");
                        }}
                        className={cn(
                          "flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                          active
                            ? "border-brand bg-brand/[0.06]"
                            : "border-navy/15 bg-white hover:border-brand/35",
                        )}
                      >
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold text-navy">{plan.dataLabel}</span>
                          <span className="block text-xs text-navy/70">
                            +{plan.validityDays} days validity
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2">
                          <span className="font-amount text-sm font-bold tabular-nums text-navy">
                            {formatEsimPrice(plan.priceNgn)}
                          </span>
                          {active && <Check className="size-4 text-brand" aria-hidden="true" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {topupPlan && (
                <>
                  <div className="mt-4">
                    <DetailList
                      rows={[
                        { label: "Current data", value: topupOrder.dataLabel },
                        { label: "Added data", value: `+${topupPlan.dataLabel} · ${topupPlan.validityDays} days` },
                        {
                          label: "New total",
                          value: `${formatEsimDataLabel(topupNewTotalGb)} (${topupOrder.dataGb} + ${topupPlan.dataGb} GB)`,
                        },
                        { label: "New expiry", value: topupNewExpiry },
                        { label: "Price", value: formatEsimPrice(topupPlan.priceNgn) },
                      ]}
                    />
                  </div>
                  <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-navy/70">
                    <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                    Top-up adds data to this eSIM. It doesn&apos;t issue a new QR code.
                  </p>

                  {topupInsufficient && (
                    <div
                      role="alert"
                      className="mt-3 rounded-xl border border-danger/25 bg-danger/10 p-3 text-sm text-navy"
                    >
                      <p className="font-semibold">
                        Add {formatNaira(topupShortfall.toFixed(2))} to your NGN wallet to top up.
                      </p>
                      <p className="mt-0.5 leading-6 text-navy/75">
                        Your current balance is {formatNaira(balance.toFixed(2))}. You have not been charged.
                      </p>
                      <Link
                        href="/wallet"
                        onClick={() => setSheetStep("closed")}
                        className="mt-2 inline-flex min-h-12 w-full items-center justify-center rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        Top up NGN wallet (add {formatNaira(topupShortfall.toFixed(2))})
                      </Link>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (topupInsufficient) return;
                      setPin("");
                      setPinError("");
                      setSheetStep("topupPin");
                    }}
                    disabled={topupInsufficient}
                    className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Continue to PIN
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>
          )}

          {sheetStep === "topupPin" && topupOrder && topupPlan && (
            <div>
              <div className="rounded-2xl border border-navy/10 bg-surface px-4 py-3 text-center">
                <p className="text-xs text-navy/70">Topping up {topupOrder.destinationName} eSIM</p>
                <p className="mt-0.5 font-amount text-2xl font-bold tabular-nums text-navy">
                  {formatEsimPrice(topupPlan.priceNgn)}
                </p>
                <p className="mt-0.5 text-xs leading-5 text-navy/70">
                  +{topupPlan.dataLabel} · {topupPlan.validityDays} days · new total{" "}
                  {formatEsimDataLabel(topupNewTotalGb)}
                </p>
              </div>
              <div className="mt-4">
                <PinPad
                  value={pin}
                  onChange={(next) => {
                    setPin(next);
                    setPinError("");
                  }}
                  onSubmit={() => void submitTopup()}
                  isSubmitting={isToppingUp}
                  error={pinError}
                  locked={lockout.isLocked}
                  lockRemainingLabel={lockout.remainingLabel}
                  submitLabel="Confirm top-up"
                  submittingLabel="Topping up…"
                  submitAmount={formatEsimPrice(topupPlan.priceNgn)}
                  length={ESIM_PIN_LENGTH}
                />
              </div>
            </div>
          )}

          {sheetStep === "topupDone" && topupReceipt && (
            <div>
              <div className="flex items-center gap-3 rounded-2xl border border-success/30 bg-success/[0.07] px-3 py-3">
                <span
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-success/15 text-success-strong"
                  aria-hidden="true"
                >
                  <Check className="size-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-navy">Top-up added</p>
                  <p className="mt-0.5 break-words text-xs leading-5 text-navy/75">
                    {topupReceipt.order.destinationName} eSIM · {topupReceipt.reference}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <DetailList
                  rows={[
                    { label: "Added data", value: `+${topupReceipt.addedDataLabel} · ${topupReceipt.addedDays} days` },
                    {
                      label: "New data total",
                      value: `${topupReceipt.newDataLabel} (${topupReceipt.previousDataGb} + ${topupReceipt.addedDataGb} GB)`,
                    },
                    { label: "New expiry", value: formatEsimDate(topupReceipt.newExpiresAt) },
                    { label: "Amount paid", value: formatNaira(topupReceipt.amountNgn) },
                    { label: "Balance after", value: formatNaira(topupReceipt.balanceAfterNgn) },
                  ]}
                />
              </div>

              <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-navy/70">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                No new QR code is needed. Your existing eSIM keeps working with the added data.
              </p>

              <button
                type="button"
                onClick={closeSheet}
                className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Done
              </button>
            </div>
          )}
        </div>
      </Sheet>
    </div>
  );
}
