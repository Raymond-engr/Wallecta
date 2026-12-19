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
import { normaliseApiError } from "@/lib/api-error";
import {
  electricityDiscoById,
  electricityDiscos,
  popularElectricityDiscos,
  savedMeters,
} from "@/lib/bill-catalog";
import { utilityReceiptToHistoryRecord } from "@/lib/bill-records";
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
  MeterType,
  SavedMeter,
} from "@/types/api/bills";
import { BillHistoryCard } from "./history-card";
import { DetailList } from "./detail-list";
import { PurchaseHelpCard } from "./help-card";
import { ReceiptSheet } from "./receipt-sheet";
import { PurchaseWalletCard } from "./wallet-card";

const MIN_AMOUNT = 500;
const MAX_AMOUNT = 500000;
const QUICK_AMOUNTS = [1000, 2000, 5000, 10000] as const;

const METER_TYPES: Record<
  MeterType,
  {
    label: string;
    meterLabel: string;
    hint: string;
    pinWord: string;
    amountHint: string;
    modalNote: string;
  }
> = {
  prepaid: {
    label: "Prepaid",
    meterLabel: "Meter number",
    hint: "Your prepaid meter number is 11 digits and is printed on the meter.",
    pinWord: "Meter",
    amountHint: "Token is sent by SMS after payment.",
    modalNote: "Token is sent by SMS after payment.",
  },
  postpaid: {
    label: "Postpaid",
    meterLabel: "Account number",
    hint: "Your postpaid account number is 11 digits and is on your bill.",
    pinWord: "Account",
    amountHint: "Payment reflects on your next bill.",
    modalNote: "Your bill updates after payment.",
  },
};

const discoTileStyles: Record<string, string> = {
  ekedc: "bg-gradient-to-br from-[#1f6feb] to-[#0b3a9e]",
  ikedc: "bg-gradient-to-br from-[#f97316] to-[#b93a06]",
  aedc: "bg-gradient-to-br from-[#16a34a] to-[#0b6b35]",
  phed: "bg-gradient-to-br from-[#0ea5a4] to-[#0f5f66]",
  ibedc: "bg-gradient-to-br from-[#7c3aed] to-[#4c1d95]",
  kedco: "bg-gradient-to-br from-[#0891b2] to-[#155e75]",
  eedc: "bg-gradient-to-br from-[#be123c] to-[#7f1d1d]",
  bedc: "bg-gradient-to-br from-[#ca8a04] to-[#713f12]",
  jed: "bg-gradient-to-br from-[#475569] to-[#1e293b]",
  kaedco: "bg-gradient-to-br from-[#0d9488] to-[#115e59]",
  yedc: "bg-gradient-to-br from-[#4f46e5] to-[#312e81]",
};

const savedDotStyles: Record<string, string> = {
  ekedc: "bg-[#0b3a9e]",
  ikedc: "bg-[#b93a06]",
  aedc: "bg-[#0b6b35]",
  phed: "bg-[#0f5f66]",
};

const digitsOnly = (value: string) => value.replace(/\D/g, "").slice(0, 11);

function formatMeter(value: string) {
  const digits = digitsOnly(value);
  return [digits.slice(0, 4), digits.slice(4, 7), digits.slice(7, 11)].filter(Boolean).join(" ");
}

function formatAmountInput(value: string) {
  if (!value) return "";
  return Number(value).toLocaleString("en-NG");
}

function recordToForm(record: BillHistoryRecord) {
  const providerName = record.details.find((row) => row.label === "Provider")?.value ?? "";
  const disco =
    electricityDiscos.find(
      (item) =>
        record.title.toLowerCase().startsWith(item.short.toLowerCase()) ||
        providerName.toLowerCase().includes(item.short.toLowerCase()) ||
        providerName.toLowerCase() === item.name.toLowerCase(),
    ) ?? electricityDiscos[0];
  const meterRow =
    record.details.find((row) => row.label === "Meter number" || row.label === "Account number")?.value ??
    "";
  const meterType =
    record.details.find((row) => row.label === "Meter type")?.value === "Postpaid"
      ? "postpaid"
      : "prepaid";
  const amount = Math.round(Number(record.amountNgn) || 0);
  return {
    discoId: disco.id,
    meterType: meterType as MeterType,
    meter: digitsOnly(meterRow),
    amount: String(amount),
  };
}

type ElectricityPurchaseProps = {
  initialDisco?: string;
  initialProvider?: string;
  initialMeter?: string;
  initialCustomerId?: string;
  initialType?: string;
  initialAmount?: string;
};

export function ElectricityPurchase({
  initialDisco,
  initialProvider,
  initialMeter,
  initialCustomerId,
  initialType,
  initialAmount,
}: ElectricityPurchaseProps) {
  const requestedDisco = initialDisco ?? initialProvider;
  const safeDisco = electricityDiscos.find((disco) => disco.id === requestedDisco)?.id ?? "ekedc";
  const safeType: MeterType = initialType === "postpaid" ? "postpaid" : "prepaid";
  const safeMeter = digitsOnly(initialMeter ?? initialCustomerId ?? "");
  const safeAmount = (initialAmount ?? "").replace(/\D/g, "").slice(0, 7);

  const { data: walletRes } = useGetWalletQuery();
  const [verifyBill] = useVerifyBillMutation();
  const [payUtilityBill, { isLoading: isPaying }] = usePayUtilityBillMutation();
  const idempotencyKey = useIdempotencyKey();
  const lockout = usePinLockout();

  const [discoId, setDiscoId] = useState(safeDisco);
  const [meterType, setMeterType] = useState<MeterType>(safeType);
  const [meter, setMeter] = useState(safeMeter);
  const [amountDigits, setAmountDigits] = useState(safeAmount);
  const [verification, setVerification] = useState<BillVerification | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [fieldError, setFieldError] = useState("");
  const [amountTouched, setAmountTouched] = useState(false);
  const [amountFocused, setAmountFocused] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [discoHelpOpen, setDiscoHelpOpen] = useState(false);
  const [allDiscosOpen, setAllDiscosOpen] = useState(false);
  const [discoQuery, setDiscoQuery] = useState("");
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
  const draftsRef = useRef<Record<string, { meter: string; verification: BillVerification | null }>>({});

  const disco = electricityDiscoById(discoId);
  const typeDef = METER_TYPES[meterType];
  const amountNumber = amountDigits ? Number(amountDigits) : 0;
  const amountValid = amountNumber >= MIN_AMOUNT && amountNumber <= MAX_AMOUNT;
  const amountError =
    amountDigits === ""
      ? ""
      : amountNumber < MIN_AMOUNT
        ? `Enter at least ${formatNaira(MIN_AMOUNT.toFixed(2))} to pay this bill.`
        : amountNumber > MAX_AMOUNT
          ? `Maximum ${formatNaira(MAX_AMOUNT.toFixed(2))} per payment.`
          : "";
  const showAmountError = Boolean(amountError) && amountTouched;
  const totalMoney = amountNumber.toFixed(2);
  const balance = walletRes?.data.availableBalance ? Number(walletRes.data.availableBalance) : 204678.33;
  const balanceAfter = balance - amountNumber;
  const shortfall = Math.max(0, amountNumber - balance);
  const insufficient = amountValid && shortfall > 0.005;
  const isVerified = Boolean(verification && verification.customerId === meter && meter.length === 11);
  const canContinue = isVerified && amountValid && !verifying;
  const formattedMeter = formatMeter(meter);
  const maxAffordable = Math.min(Math.floor(balance), MAX_AMOUNT);
  const unitsEstimate = amountValid ? (amountNumber / disco.rateNgnPerKwh).toFixed(1) : null;
  const filteredDiscos = electricityDiscos.filter((item) => {
    const query = discoQuery.trim().toLowerCase();
    if (!query) return true;
    return (
      item.name.toLowerCase().includes(query) ||
      item.short.toLowerCase().includes(query) ||
      item.tag.toLowerCase().includes(query)
    );
  });

  const draftKey = (nextDiscoId: string, nextType: MeterType) => `${nextDiscoId}:${nextType}`;

  const saveCurrentDraft = useCallback(() => {
    draftsRef.current[draftKey(discoId, meterType)] = { meter, verification };
  }, [discoId, meter, meterType, verification]);

  const verifyCustomer = useCallback(
    async (discoToVerify: string, meterToVerify: string) => {
      const digits = digitsOnly(meterToVerify);
      if (digits.length !== 11) {
        setVerification(null);
        setFieldError("Enter a valid 11-digit number to verify.");
        return;
      }
      const seq = verifySeq.current + 1;
      verifySeq.current = seq;
      setVerifying(true);
      setVerification(null);
      setFieldError("");
      try {
        const result = await verifyBill({
          service: "electricity",
          provider: discoToVerify,
          customerId: digits,
        }).unwrap();
        if (seq !== verifySeq.current) return;
        setVerification(result.data);
      } catch (error) {
        if (seq !== verifySeq.current) return;
        const normalised = normaliseApiError(
          error,
          "We couldn't verify this meter. Check the number and try again.",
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
    if (safeMeter.length !== 11) return;
    const timer = window.setTimeout(() => {
      autoVerified.current = true;
      void verifyCustomer(safeDisco, safeMeter);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [safeDisco, safeMeter, verifyCustomer]);

  function changeDisco(nextDiscoId: string) {
    if (nextDiscoId === discoId) return;
    const nextDisco = electricityDiscoById(nextDiscoId);
    saveCurrentDraft();
    const nextDraft = draftsRef.current[draftKey(nextDisco.id, meterType)];
    verifySeq.current += 1;
    setVerifying(false);
    setDiscoId(nextDisco.id);
    setMeter(nextDraft?.meter ?? "");
    setVerification(nextDraft?.verification ?? null);
    setFieldError("");
    setPendingSavedId(null);
    setHelpOpen(false);
    setDiscoHelpOpen(false);
    setAllDiscosOpen(false);
    setPinError("");
    setRetryNotice(
      meter && !nextDraft?.meter
        ? `Meter cleared — enter your ${nextDisco.name} ${typeDef.label.toLowerCase()} meter.`
        : "",
    );
    idempotencyKey.renew();
  }

  function changeMeterType(nextType: MeterType) {
    if (nextType === meterType) return;
    saveCurrentDraft();
    const nextDraft = draftsRef.current[draftKey(discoId, nextType)];
    verifySeq.current += 1;
    setVerifying(false);
    setMeterType(nextType);
    setMeter(nextDraft?.meter ?? "");
    setVerification(nextDraft?.verification ?? null);
    setFieldError("");
    setPendingSavedId(null);
    setHelpOpen(false);
    setPinError("");
    setRetryNotice(
      meter && !nextDraft?.meter
        ? `Meter cleared — enter your ${disco.name} ${METER_TYPES[nextType].label.toLowerCase()} number.`
        : "",
    );
    idempotencyKey.renew();
  }

  function changeMeter(value: string) {
    verifySeq.current += 1;
    setVerifying(false);
    setMeter(digitsOnly(value));
    setVerification(null);
    setFieldError("");
    setPendingSavedId(null);
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
  }

  function handleMeterBlur() {
    if (meter.length > 0 && meter.length !== 11) {
      setFieldError(`Enter a valid 11-digit ${typeDef.meterLabel.toLowerCase()}.`);
    }
  }

  function applySavedMeter(saved: SavedMeter) {
    saveCurrentDraft();
    verifySeq.current += 1;
    setVerifying(false);
    setPendingSavedId(null);
    setDiscoId(saved.discoId);
    setMeterType(saved.meterType);
    setMeter(saved.meterNumber);
    setVerification(null);
    setFieldError("");
    setHelpOpen(false);
    setDiscoHelpOpen(false);
    setAllDiscosOpen(false);
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
    void verifyCustomer(saved.discoId, saved.meterNumber);
  }

  function requestSavedMeter(saved: SavedMeter) {
    const needsConfirm =
      (meter.length > 0 && meter !== saved.meterNumber) ||
      saved.discoId !== discoId ||
      saved.meterType !== meterType;
    if (needsConfirm) {
      setPendingSavedId(saved.id);
      return;
    }
    applySavedMeter(saved);
  }

  function changeVerifiedMeter() {
    verifySeq.current += 1;
    setVerifying(false);
    setVerification(null);
    setFieldError("");
    idempotencyKey.renew();
    window.setTimeout(() => document.getElementById("electricity-meter")?.focus(), 0);
  }

  function changeAmount(value: string) {
    setAmountDigits(value.replace(/\D/g, "").slice(0, 7));
    setAmountTouched(false);
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
  }

  function setQuickAmount(value: number) {
    setAmountDigits(String(value));
    setAmountTouched(true);
    setRetryNotice("");
    setPinError("");
    idempotencyKey.renew();
  }

  function useMaxAmount() {
    const max = Math.max(0, Math.min(Math.floor(balance), MAX_AMOUNT));
    setAmountDigits(String(max));
    setAmountTouched(true);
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

  function focusAmount() {
    setSheetStep("closed");
    window.setTimeout(() => {
      const input = document.getElementById("electricity-amount");
      input?.scrollIntoView({ block: "center" });
      input?.focus({ preventScroll: true });
    }, 50);
  }

  function focusMeter() {
    setSheetStep("closed");
    window.setTimeout(() => {
      const input = document.getElementById("electricity-meter");
      input?.scrollIntoView({ block: "center" });
      input?.focus({ preventScroll: true });
    }, 50);
  }

  function reduceToAffordable() {
    if (maxAffordable >= MIN_AMOUNT) {
      setAmountDigits(String(maxAffordable));
      setAmountTouched(true);
      idempotencyKey.renew();
    }
  }

  function applyRecord(record: BillHistoryRecord, kind: "retry" | "repeat") {
    const target = recordToForm(record);
    verifySeq.current += 1;
    setVerifying(false);
    setPendingAction(null);
    setSheetStep("closed");
    setDiscoId(target.discoId);
    setMeterType(target.meterType);
    setMeter(target.meter);
    setAmountDigits(target.amount);
    setAmountTouched(true);
    setVerification(null);
    setFieldError("");
    setPin("");
    setPinError("");
    setPendingSavedId(null);
    setHelpOpen(false);
    setDiscoHelpOpen(false);
    setAllDiscosOpen(false);
    setRetryNotice(
      kind === "retry"
        ? "Retry details loaded from your refunded payment. Check them and continue."
        : "Details loaded from your recent payment. Check them and continue.",
    );
    idempotencyKey.renew();
    void verifyCustomer(target.discoId, target.meter);
    window.setTimeout(() => {
      document.getElementById("electricity-buy")?.scrollIntoView({ block: "start" });
    }, 0);
  }

  function requestRecord(record: BillHistoryRecord, kind: "retry" | "repeat") {
    const hasEdits =
      meter.length > 0 ||
      amountDigits.length > 0 ||
      discoId !== "ekedc" ||
      meterType !== "prepaid";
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
      setPinError("Verify your meter before paying.");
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
          service: "electricity",
          provider: disco.id,
          providerName: verification.providerName || disco.name,
          customerId: meter,
          customerName: verification.customerName,
          meterType,
          amountNgn: totalMoney,
        }).unwrap(),
      );
      lockout.reset();
      idempotencyKey.renew();
      setPin("");
      setSheetStep("closed");
      setAmountDigits("");
      setAmountTouched(false);
      setRetryNotice("");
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

  const summaryMeter = isVerified
    ? formattedMeter
    : meter.length > 0
      ? "Not verified"
      : "Not provided";
  const totalLabel = amountValid ? formatNaira(totalMoney) : "—";
  const pendingPreview = pendingAction ? recordToForm(pendingAction.record) : null;
  const pendingDisco = pendingPreview ? electricityDiscoById(pendingPreview.discoId) : null;

  return (
    <div>
      <header className="mb-4">
        <h1 className="text-xl font-bold leading-tight tracking-[-0.02em] text-navy sm:text-2xl">
          Electricity
        </h1>
        <p className="mt-1 text-sm text-navy/70">
          Pay prepaid or postpaid electricity bills from your NGN wallet.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
        <div className="min-w-0">
          <section id="electricity-buy" aria-labelledby="electricity-buy-title" className={cn(card, "p-4 sm:p-5")}>
            <div className="border-b border-navy/10 pb-4">
              <h2 id="electricity-buy-title" className="text-base font-bold text-navy sm:text-lg">
                Pay your electricity bill
              </h2>
              <p className="mt-1 text-sm text-navy/70">
                Pick your disco, verify the meter, enter an amount.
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
                  Select disco
                </span>
                <button
                  type="button"
                  onClick={() => setDiscoHelpOpen((open) => !open)}
                  aria-expanded={discoHelpOpen}
                  aria-controls="electricity-disco-help"
                  className="inline-flex min-h-11 items-center gap-1 px-1 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <CircleHelp className="size-3.5" aria-hidden="true" />
                  Which disco serves me?
                </button>
              </div>

              {discoHelpOpen && (
                <p
                  id="electricity-disco-help"
                  className="mb-2 rounded-xl border border-navy/10 bg-surface p-3 text-sm leading-6 text-navy/75"
                >
                  Check the disco name on your meter or last bill. Eko serves Lagos Island and Lekki, Ikeja
                  Electric serves Lagos Mainland, Abuja serves the FCT, and PHED serves Rivers.{" "}
                  <Link href="/support" className="font-semibold text-brand underline underline-offset-2">
                    Contact support
                  </Link>{" "}
                  if you still aren&apos;t sure.
                </p>
              )}

              <div role="group" aria-label="Electricity disco" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {popularElectricityDiscos.map((item) => {
                  const active = item.id === discoId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => changeDisco(item.id)}
                      aria-pressed={active}
                      className={cn(
                        "flex min-h-[84px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-1.5 py-2.5 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        active
                          ? "border-brand bg-brand/[0.06] shadow-[0_2px_10px_rgba(47,47,228,0.12)]"
                          : "border-navy/15 bg-surface hover:border-brand/35",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-9 place-items-center rounded-xl text-sm font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_6px_rgba(6,6,74,0.14)]",
                          discoTileStyles[item.id],
                        )}
                        aria-hidden="true"
                      >
                        {item.mark}
                      </span>
                      <span className="text-center text-xs font-bold leading-tight text-navy sm:text-sm">
                        {item.name}
                      </span>
                      <span className="text-center text-[11px] leading-tight text-navy/70">{item.tag}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setAllDiscosOpen((open) => !open)}
                aria-expanded={allDiscosOpen}
                aria-controls="electricity-all-discos"
                className="mt-2 inline-flex min-h-11 items-center text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                {allDiscosOpen ? "Hide all discos" : `See all ${electricityDiscos.length} discos`}
              </button>

              {allDiscosOpen && (
                <div id="electricity-all-discos" className="mt-1 rounded-xl border border-navy/10 bg-surface p-3">
                  <label htmlFor="electricity-disco-search" className="sr-only">
                    Search discos
                  </label>
                  <input
                    id="electricity-disco-search"
                    type="search"
                    value={discoQuery}
                    onChange={(event) => setDiscoQuery(event.target.value)}
                    placeholder="Search disco or area"
                    className="h-11 w-full rounded-control border border-navy/20 bg-white px-3 text-sm text-navy outline-none placeholder:text-navy/50 focus:border-brand focus:ring-2 focus:ring-brand/15"
                  />
                  {filteredDiscos.length === 0 ? (
                    <p className="mt-2 text-sm text-navy/70">No discos match that search.</p>
                  ) : (
                    <div role="group" aria-label="All discos" className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {filteredDiscos.map((item) => {
                        const active = item.id === discoId;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => changeDisco(item.id)}
                            aria-pressed={active}
                            className={cn(
                              "flex min-h-11 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                              active
                                ? "border-brand bg-brand/10 text-navy"
                                : "border-navy/15 bg-white text-navy hover:border-brand/35",
                            )}
                          >
                            <span className="font-semibold">{item.name}</span>
                            <span className="text-right text-xs text-navy/70">{item.tag}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="pt-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="electricity-meter"
                  className="flex items-center gap-2 text-sm font-semibold text-navy"
                >
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-[11px] font-bold text-brand">
                    2
                  </span>
                  {typeDef.meterLabel}
                </label>
                <button
                  type="button"
                  onClick={() => setHelpOpen((open) => !open)}
                  aria-expanded={helpOpen}
                  aria-controls="electricity-meter-help"
                  className="inline-flex min-h-11 items-center gap-1 px-1 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  <CircleHelp className="size-3.5" aria-hidden="true" />
                  Where do I find it?
                </button>
              </div>

              {helpOpen && (
                <p
                  id="electricity-meter-help"
                  className="mb-2 rounded-xl border border-navy/10 bg-surface p-3 text-sm leading-6 text-navy/75"
                >
                  {typeDef.hint} Example format: {disco.placeholder}.{" "}
                  <Link href="/support" className="font-semibold text-brand underline underline-offset-2">
                    Contact support
                  </Link>{" "}
                  if you still can&apos;t find it.
                </p>
              )}

              <div
                role="group"
                aria-label="Meter type"
                className="mb-2.5 grid grid-cols-2 gap-1 rounded-control border border-navy/10 bg-surface p-1"
              >
                {(["prepaid", "postpaid"] as const).map((option) => {
                  const selected = option === meterType;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => changeMeterType(option)}
                      aria-pressed={selected}
                      className={cn(
                        "min-h-11 rounded-[10px] px-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        selected
                          ? "bg-white text-brand shadow-[0_1px_3px_rgba(6,6,74,0.14)]"
                          : "text-navy/65 hover:text-navy",
                      )}
                    >
                      {METER_TYPES[option].label}
                    </button>
                  );
                })}
              </div>

              <div className="mb-2.5 flex flex-wrap items-center gap-2">
                <span className="text-xs text-navy/70">Saved</span>
                {savedMeters.map((saved) => {
                  const selected =
                    isVerified && saved.discoId === discoId && saved.meterNumber === meter;
                  return (
                    <button
                      key={saved.id}
                      type="button"
                      onClick={() => requestSavedMeter(saved)}
                      aria-pressed={selected}
                      aria-label={`Use saved ${saved.label} ${METER_TYPES[saved.meterType].label} meter`}
                      className={cn(
                        "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        selected
                          ? "border-brand/40 bg-brand/10 text-navy"
                          : "border-brand/20 bg-surface text-navy hover:border-brand/40",
                      )}
                    >
                      <span
                        className={cn(
                          "size-2 rounded-full",
                          savedDotStyles[saved.discoId] ?? "bg-navy/50",
                        )}
                        aria-hidden="true"
                      />
                      {saved.label}
                      <span className="text-[11px] font-medium text-navy/60">
                        {METER_TYPES[saved.meterType].label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {pendingSavedId && (
                <div
                  role="alert"
                  className="mb-2 rounded-xl border border-pending/40 bg-pending/15 p-3 text-sm text-navy"
                >
                  <p className="font-semibold">Use saved meter?</p>
                  <p className="mt-0.5 text-navy/75">
                    {(() => {
                      const saved = savedMeters.find((item) => item.id === pendingSavedId);
                      if (!saved) return "This will replace the details currently in the form.";
                      const savedDisco = electricityDiscoById(saved.discoId);
                      return `This switches to ${savedDisco.name} · ${METER_TYPES[saved.meterType].label} and replaces the details currently in the form.`;
                    })()}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const saved = savedMeters.find((item) => item.id === pendingSavedId);
                        if (saved) applySavedMeter(saved);
                      }}
                      className="inline-flex min-h-11 items-center rounded-control bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover"
                    >
                      Use saved meter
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
                  id="electricity-meter"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={formatMeter(meter)}
                  onChange={(event) => changeMeter(event.target.value)}
                  onBlur={handleMeterBlur}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      if (!isVerified) void verifyCustomer(discoId, meter);
                    }
                  }}
                  placeholder={disco.placeholder}
                  aria-invalid={Boolean(fieldError)}
                  aria-describedby={`electricity-meter-hint${fieldError ? " electricity-meter-error" : ""}`}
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
                    onClick={() => void verifyCustomer(discoId, meter)}
                    disabled={verifying}
                    aria-busy={verifying}
                    className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-[10px] bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-65"
                  >
                    {verifying && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                    {verifying ? "Verifying…" : "Verify"}
                  </button>
                )}
              </div>
              <p id="electricity-meter-hint" className="mt-2 text-xs leading-5 text-navy/70">
                {typeDef.hint}
              </p>
              {fieldError && (
                <p
                  id="electricity-meter-error"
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
                      {typeDef.label} · {disco.band} · {disco.address}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={changeVerifiedMeter}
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
                  htmlFor="electricity-amount"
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
                  showAmountError ? "border-danger/60" : "border-navy/30",
                )}
              >
                <span className="font-amount text-base font-bold text-navy" aria-hidden="true">
                  ₦
                </span>
                <input
                  id="electricity-amount"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={amountFocused ? amountDigits : formatAmountInput(amountDigits)}
                  onChange={(event) => changeAmount(event.target.value)}
                  onFocus={() => setAmountFocused(true)}
                  onBlur={() => {
                    setAmountFocused(false);
                    setAmountTouched(true);
                  }}
                  placeholder="10,000"
                  aria-invalid={showAmountError}
                  aria-describedby={`electricity-amount-hint${showAmountError ? " electricity-amount-error" : ""}`}
                  className="h-11 min-w-0 flex-1 bg-transparent font-amount text-base font-bold tabular-nums text-navy outline-none placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-navy/50"
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <p id="electricity-amount-hint" className="text-xs leading-5 text-navy/70">
                  Available{" "}
                  <span className="font-amount font-semibold text-navy">{formatNaira(balance.toFixed(2))}</span>{" "}
                  · {typeDef.amountHint}
                </p>
                <button
                  type="button"
                  onClick={useMaxAmount}
                  className="inline-flex min-h-11 items-center px-1 text-xs font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                >
                  Use max
                </button>
              </div>
              {unitsEstimate && (
                <p className="mt-1 text-xs leading-5 text-navy/70">
                  {disco.band} ≈ ₦{disco.rateNgnPerKwh}/kWh · {formatNaira(totalMoney)} ≈{" "}
                  <span className="font-amount font-semibold text-navy">{unitsEstimate} kWh</span>
                </p>
              )}
              {showAmountError && (
                <p
                  id="electricity-amount-error"
                  role="alert"
                  className="mt-1 text-sm font-semibold text-danger-strong"
                >
                  {amountError}
                </p>
              )}
            </div>

            {insufficient && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-danger/25 bg-danger/10 p-3 text-sm text-navy"
              >
                <p className="font-semibold">
                  Your wallet is {formatNaira(shortfall.toFixed(2))} short for this bill.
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

            <p className="sr-only" aria-live="polite">
              {amountValid ? `Total to pay ${formatNaira(totalMoney)}` : ""}
            </p>

            <div className="sticky bottom-[70px] z-20 -mx-4 mt-4 border-t border-navy/10 bg-canvas/95 px-4 py-3 backdrop-blur sm:-mx-5 sm:px-5 lg:bottom-0">
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1 text-xs text-navy/70">
                <p className="min-w-0 break-words">
                  {disco.name} {typeDef.label} ·{" "}
                  <span
                    className={cn(
                      "font-semibold",
                      isVerified ? "font-amount tabular-nums text-navy" : "text-danger-strong",
                    )}
                  >
                    {summaryMeter}
                  </span>
                </p>
                <p className="shrink-0 text-right">
                  NGN Wallet {formatNaira(balance.toFixed(2))} → after{" "}
                  <span
                    className={cn(
                      "font-amount font-semibold tabular-nums",
                      insufficient ? "text-danger-strong" : "text-navy",
                    )}
                  >
                    {amountValid
                      ? insufficient
                        ? `${formatNaira(shortfall.toFixed(2))} short`
                        : formatNaira(balanceAfter.toFixed(2))
                      : "—"}
                  </span>
                </p>
              </div>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs text-navy/70">Total to pay</p>
                  <p className="font-amount text-xl font-bold tabular-nums text-navy">{totalLabel}</p>
                </div>
                <button
                  type="button"
                  onClick={openReview}
                  disabled={!canContinue}
                  aria-describedby={!canContinue ? "electricity-continue-hint" : undefined}
                  className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-[240px]"
                >
                  <LockKeyhole className="size-4" aria-hidden="true" />
                  Pay bill
                  {amountValid && (
                    <span className="border-l border-white/30 pl-2.5 font-amount tabular-nums">
                      {formatNaira(totalMoney)}
                    </span>
                  )}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              </div>
              {!canContinue && (
                <p id="electricity-continue-hint" className="mt-1 text-xs text-navy/70">
                  {!isVerified
                    ? `Verify your ${typeDef.meterLabel.toLowerCase()} to continue.`
                    : amountDigits === ""
                      ? "Enter an amount to continue."
                      : "Enter a valid amount to continue."}
                </p>
              )}
              <p className="mt-2 text-center text-xs text-navy/70">
                Secured with your 6-digit PIN · {typeDef.amountHint}
              </p>
            </div>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <PurchaseWalletCard />
          <BillHistoryCard
            title="Recent payments"
            service="electricity"
            limit={3}
            onRetry={(record) => requestRecord(record, "retry")}
            onRepeat={(record) => requestRecord(record, "repeat")}
            repeatLabel="Pay again"
          />
          <PurchaseHelpCard
            subtitle="We're online 24/7 for failed or delayed meter top-ups."
            items={[
              { icon: ShieldCheck, label: "Meter details confirmed before payment" },
              { icon: Check, label: "Token and receipt saved to your history" },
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
          setPendingAction(null);
        }}
        title={
          sheetStep === "pin"
            ? "Enter transaction PIN"
            : sheetStep === "replace"
              ? "Replace current details?"
              : "Confirm payment"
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
        backLabel="Back to payment details"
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
                  { label: "Disco", value: disco.name },
                  { label: "Meter type", value: typeDef.label },
                  { label: typeDef.meterLabel, value: formattedMeter },
                  { label: "Account name", value: verification?.customerName ?? "—" },
                  ...(unitsEstimate
                    ? [{ label: "Estimated units", value: `${unitsEstimate} kWh (${disco.band})` }]
                    : []),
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
                onClick={focusAmount}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Edit amount
              </button>
              <button
                type="button"
                onClick={focusMeter}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Change meter
              </button>
            </div>

            {insufficient ? (
              <div
                role="alert"
                className="mt-2 rounded-xl border border-danger/25 bg-danger/10 p-3 text-sm text-navy"
              >
                <p className="font-semibold">
                  Add {formatNaira(shortfall.toFixed(2))} to your NGN wallet to pay this bill.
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
                  {maxAffordable >= MIN_AMOUNT && (
                    <button
                      type="button"
                      onClick={reduceToAffordable}
                      className="inline-flex min-h-11 items-center justify-center rounded-control border border-navy/15 bg-white px-4 text-sm font-semibold text-navy transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      Pay {formatNaira(maxAffordable.toFixed(2))} instead
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={focusAmount}
                    className="inline-flex min-h-11 items-center justify-center rounded-control border border-navy/15 bg-white px-4 text-sm font-semibold text-navy transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    Edit amount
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
                className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <ShieldCheck className="size-4" aria-hidden="true" />
                Continue to PIN
              </button>
            )}
            <p className="mt-2 text-center text-sm text-navy/70">{typeDef.modalNote}</p>
          </div>
        )}

        {sheetStep === "pin" && (
          <div>
            <p className="text-sm leading-6 text-navy/75">
              Pay <strong className="font-amount font-bold text-navy">{formatNaira(totalMoney)}</strong> to{" "}
              <strong className="font-semibold text-navy">{disco.name}</strong>.
              <br />
              {typeDef.pinWord}{" "}
              <strong className="font-amount font-semibold text-navy">{formattedMeter}</strong>
            </p>
            <p className="mt-1 text-xs leading-5 text-navy/70">
              NGN Wallet {formatNaira(balance.toFixed(2))} → after {formatNaira(balanceAfter.toFixed(2))}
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
                submitLabel="Pay bill"
                submitAmount={formatNaira(totalMoney)}
              />
            </div>
          </div>
        )}

        {sheetStep === "replace" && pendingAction && pendingPreview && pendingDisco && (
          <div>
            <p className="text-sm leading-6 text-navy/75">
              {pendingAction.kind === "retry" ? "Retry" : "Pay again"} details from{" "}
              <strong className="font-semibold text-navy">{pendingAction.record.title}</strong> will replace
              the details currently in the form.
            </p>
            <div className="mt-4">
              <DetailList
                rows={[
                  { label: "Disco", value: pendingDisco.name },
                  { label: "Meter type", value: METER_TYPES[pendingPreview.meterType].label },
                  {
                    label: METER_TYPES[pendingPreview.meterType].meterLabel,
                    value: formatMeter(pendingPreview.meter),
                  },
                  { label: "Amount", value: formatNaira((Number(pendingPreview.amount) || 0).toFixed(2)) },
                ]}
              />
            </div>
            <div className="mt-4 flex flex-col gap-2">
              <button
                type="button"
                onClick={() => applyRecord(pendingAction.record, pendingAction.kind)}
                className="inline-flex min-h-12 items-center justify-center rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Use {pendingAction.record.title} details
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingAction(null);
                  setSheetStep("closed");
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-control border border-navy/15 bg-white px-4 text-sm font-semibold text-navy transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                Keep my entry
              </button>
            </div>
          </div>
        )}
      </Sheet>

      <ReceiptSheet record={successRecord} onClose={() => setSuccessRecord(null)} />
    </div>
  );
}
