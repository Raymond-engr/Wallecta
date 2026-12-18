"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Globe, LockKeyhole, ShieldCheck } from "lucide-react";
import { PinPad } from "@/components/app/pin-pad";
import { Sheet } from "@/components/app/sheet";
import { DetailList } from "@/components/bills/detail-list";
import { BillHistoryCard } from "@/components/bills/history-card";
import { PurchaseHelpCard } from "@/components/bills/help-card";
import { PurchaseWalletCard } from "@/components/bills/wallet-card";
import { normaliseApiError } from "@/lib/api-error";
import { useIdempotencyKey } from "@/lib/idempotency";
import {
  defaultIntlAmount,
  formatIntlLocalAmount,
  formatIntlRate,
  groupIntlPhone,
  INTL_PIN_LENGTH,
  intlAirtimeDestinations,
  intlDestinationById,
  intlLocalSymbol,
} from "@/lib/intl-airtime-catalog";
import { formatNaira } from "@/lib/money";
import { isInvalidPinError, usePinLockout } from "@/lib/pin-lockout";
import { withPin } from "@/lib/pin-vault";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetWalletQuery } from "@/store/api/walletApi";
import { useBuyIntlAirtimeMutation, useGetBillHistoryQuery } from "@/store/api/servicesApi";
import type { BillHistoryRecord, IntlAirtimeReceipt } from "@/types/api/bills";

const INITIAL_DESTINATION = intlAirtimeDestinations[0];

type SheetStep = "closed" | "review" | "pin" | "success";

const digitsOnly = (value: string, max = 12) => value.replace(/\D/g, "").slice(0, max);

export function IntlAirtimePurchase({ initialRetryId }: { initialRetryId?: string }) {
  const { data: walletRes } = useGetWalletQuery();
  const { data: historyRes } = useGetBillHistoryQuery();
  const [buyIntlAirtime, { isLoading: isBuying }] = useBuyIntlAirtimeMutation();
  const idempotencyKey = useIdempotencyKey();
  const lockout = usePinLockout();

  const [destinationId, setDestinationId] = useState(INITIAL_DESTINATION.id);
  const [carrierId, setCarrierId] = useState(INITIAL_DESTINATION.carriers[0].id);
  const [phone, setPhone] = useState(INITIAL_DESTINATION.samplePhone ?? "");
  const [amountInput, setAmountInput] = useState(
    String(defaultIntlAmount(INITIAL_DESTINATION)),
  );
  const [phoneError, setPhoneError] = useState("");
  const [amountError, setAmountError] = useState("");
  const [sheetStep, setSheetStep] = useState<SheetStep>("closed");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [receipt, setReceipt] = useState<IntlAirtimeReceipt | null>(null);
  const [retryNotice, setRetryNotice] = useState("");

  const payingRef = useRef(false);
  const retryAppliedRef = useRef(false);
  const buyHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const phoneRef = useRef<HTMLInputElement | null>(null);
  const amountRef = useRef<HTMLInputElement | null>(null);

  const destination = intlDestinationById(destinationId) ?? INITIAL_DESTINATION;
  const carrier =
    destination.carriers.find((item) => item.id === carrierId) ?? destination.carriers[0];
  const amountLocal = Number(amountInput) || 0;
  const amountNgn = Math.round(amountLocal * Number(destination.rateNgnPerUnit) * 100) / 100;
  const totalMoney = amountNgn.toFixed(2);
  const totalLabel = formatNaira(totalMoney, { decimals: 0 });
  const localLabel = formatIntlLocalAmount(destination, amountLocal);
  const rateLabel = formatIntlRate(destination);
  const localPrefix = intlLocalSymbol(destination).trim();
  const phoneDisplay = phone
    ? `${destination.dialCode} ${groupIntlPhone(phone)}`
    : "Not provided";
  const balance = walletRes?.data.availableBalance
    ? Number(walletRes.data.availableBalance)
    : 204678.33;
  const balanceAfter = balance - amountNgn;
  const shortfall = Math.max(0, amountNgn - balance);
  const insufficient = shortfall > 0.005;

  const applyRecord = useCallback(
    (record: BillHistoryRecord) => {
      const recipient = record.details.find((row) => row.label === "Recipient")?.value ?? "";
      const [countryPart, carrierPart] = recipient.split("·").map((part) => part.trim());
      const nextDestination =
        intlAirtimeDestinations.find((item) => item.country === countryPart) ??
        intlAirtimeDestinations.find((item) => record.title.includes(item.country)) ??
        INITIAL_DESTINATION;
      const nextCarrier =
        nextDestination.carriers.find(
          (item) => item.name.toLowerCase() === carrierPart?.toLowerCase(),
        ) ?? nextDestination.carriers[0];

      const phoneValue = record.details.find((row) => row.label === "Phone number")?.value ?? "";
      const phoneDigits = phoneValue.replace(/\D/g, "");
      const dialDigits = nextDestination.dialCode.replace(/\D/g, "");
      const localPhone = phoneDigits.startsWith(dialDigits)
        ? phoneDigits.slice(dialDigits.length)
        : phoneDigits;
      const localValue = record.details.find((row) => row.label === "Recipient gets")?.value ?? "";
      const parsedAmount = Number(localValue.replace(/\D/g, ""));

      setDestinationId(nextDestination.id);
      setCarrierId(nextCarrier.id);
      setPhone(localPhone.slice(0, 12));
      setAmountInput(String(parsedAmount || defaultIntlAmount(nextDestination)));
      setRetryNotice("Retry details loaded from your refunded top-up. Check them and continue.");
      setSheetStep("closed");
      setPin("");
      setPinError("");
      setPhoneError("");
      setAmountError("");
      setReceipt(null);
      idempotencyKey.renew();
      window.setTimeout(() => {
        buyHeadingRef.current?.scrollIntoView({ block: "start" });
        buyHeadingRef.current?.focus({ preventScroll: true });
      }, 0);
    },
    [idempotencyKey],
  );

  useEffect(() => {
    if (!initialRetryId || retryAppliedRef.current) return;
    const record = historyRes?.data.find((item) => item.id === initialRetryId);
    if (!record) return;
    retryAppliedRef.current = true;
    const timer = window.setTimeout(() => applyRecord(record), 0);
    return () => window.clearTimeout(timer);
  }, [applyRecord, historyRes, initialRetryId]);

  function changeDestination(nextId: string) {
    const next = intlDestinationById(nextId);
    if (!next || next.id === destinationId) return;
    setDestinationId(next.id);
    setCarrierId(next.carriers[0].id);
    setPhone(next.samplePhone ?? "");
    setAmountInput(String(next.quickAmounts[0] ?? next.minAmount));
    setPhoneError("");
    setAmountError("");
    setRetryNotice("");
    setPinError("");
    setSheetStep("closed");
    setPin("");
    setReceipt(null);
    idempotencyKey.renew();
  }

  function changeCarrier(nextId: string) {
    if (nextId === carrierId) return;
    setCarrierId(nextId);
    setPinError("");
    idempotencyKey.renew();
  }

  function changePhone(value: string) {
    setPhone(digitsOnly(value));
    setPhoneError("");
    setPinError("");
    idempotencyKey.renew();
  }

  function changeAmount(value: string) {
    setAmountInput(digitsOnly(value, 4));
    setAmountError("");
    setPinError("");
    idempotencyKey.renew();
  }

  function selectQuickAmount(value: number) {
    setAmountInput(String(value));
    setAmountError("");
    setPinError("");
    idempotencyKey.renew();
  }

  function validatePhone() {
    if (phone.length < 7 || phone.length > 12) {
      setPhoneError("Enter a valid recipient number (7–12 digits).");
      phoneRef.current?.focus();
      return false;
    }
    setPhoneError("");
    return true;
  }

  function validateAmount() {
    if (amountLocal < destination.minAmount) {
      setAmountError(
        `Enter at least ${formatIntlLocalAmount(destination, destination.minAmount)} of airtime.`,
      );
      amountRef.current?.focus();
      return false;
    }
    if (amountLocal > destination.maxAmount) {
      setAmountError(
        `Maximum ${formatIntlLocalAmount(destination, destination.maxAmount)} per top-up.`,
      );
      amountRef.current?.focus();
      return false;
    }
    setAmountError("");
    return true;
  }

  function openReview() {
    const validPhone = validatePhone();
    const validAmount = validateAmount();
    if (!validPhone || !validAmount) return;
    setPin("");
    setPinError("");
    setSheetStep("review");
  }

  function closeSheet() {
    if (isBuying) return;
    const leaving = sheetStep;
    setSheetStep("closed");
    setPin("");
    setPinError("");
    if (leaving === "success") setReceipt(null);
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

  async function submitPurchase() {
    if (payingRef.current || isBuying || lockout.isLocked) return;
    if (pin.length !== INTL_PIN_LENGTH) {
      setPinError(`Enter your ${INTL_PIN_LENGTH}-digit transaction PIN.`);
      return;
    }
    if (insufficient) {
      setPinError("");
      setSheetStep("review");
      return;
    }

    payingRef.current = true;
    setPinError("");
    try {
      const result = await withPin(pin, () =>
        buyIntlAirtime({
          idempotencyKey: idempotencyKey.get(),
          destinationId: destination.id,
          carrierId: carrier.id,
          phone,
          amountLocal,
        }).unwrap(),
      );
      lockout.reset();
      idempotencyKey.renew();
      setPin("");
      setRetryNotice("");
      setReceipt(result.data);
      setSheetStep("success");
    } catch (error) {
      const normalised = normaliseApiError(
        error,
        "We couldn't send this top-up. Check your transaction history before trying again.",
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
      } else if (
        normalised.code === "INSUFFICIENT_FUNDS" ||
        normalised.code === "AMOUNT_LIMIT" ||
        normalised.code === "INVALID_AMOUNT" ||
        normalised.code === "INVALID_PHONE"
      ) {
        setPinError("");
        if (normalised.code === "INVALID_PHONE") setPhoneError(normalised.message);
        if (normalised.code === "INVALID_AMOUNT" || normalised.code === "AMOUNT_LIMIT") {
          setAmountError(normalised.message);
        }
        setSheetStep("review");
      } else {
        setPinError(normalised.message);
      }
    } finally {
      payingRef.current = false;
    }
  }

  const sheetTitle =
    sheetStep === "review"
      ? "Confirm payment"
      : sheetStep === "pin"
        ? "Enter transaction PIN"
        : sheetStep === "success"
          ? "Airtime sent"
          : "";
  const receiptDestination = receipt ? intlDestinationById(receipt.destinationId) : undefined;

  return (
    <div>
      <header className="mb-4">
        <h1 className="text-xl font-bold leading-tight tracking-[-0.02em] text-navy sm:text-2xl">
          International Airtime
        </h1>
        <p className="mt-1 text-sm leading-6 text-navy/70">
          Send airtime to US, UK, Canada and UAE numbers from your NGN wallet.
        </p>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,657fr)_minmax(0,433fr)] xl:gap-6">
        <div className="min-w-0">
          <section
            id="intl-airtime-buy"
            aria-labelledby="intl-airtime-buy-title"
            className={cn(card, "p-4 sm:p-5")}
          >
            <div className="border-b border-navy/10 pb-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2
                    id="intl-airtime-buy-title"
                    ref={buyHeadingRef}
                    tabIndex={-1}
                    className="text-base font-bold text-navy outline-none sm:text-lg"
                  >
                    Send international airtime
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-navy/70">
                    Top up a phone number abroad from your NGN wallet.
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-brand/10 px-3 py-1.5 text-xs font-semibold text-brand">
                  <LockKeyhole className="size-3.5" aria-hidden="true" /> Secured by PIN
                </span>
              </div>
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
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-[11px] font-bold text-brand">
                    1
                  </span>
                  Select destination
                </span>
                <span className="text-xs text-navy/70">Sample rates</span>
              </div>

              <div
                role="group"
                aria-label="Destination country"
                className="grid grid-cols-2 gap-2"
              >
                {intlAirtimeDestinations.map((item) => {
                  const active = item.id === destinationId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => changeDestination(item.id)}
                      aria-pressed={active}
                      className={cn(
                        "flex min-h-[104px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        active
                          ? "border-brand bg-brand/[0.06] shadow-[0_2px_10px_rgba(47,47,228,0.12)]"
                          : "border-navy/15 bg-surface hover:border-brand/35",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-9 place-items-center rounded-xl text-xs font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_2px_6px_rgba(6,6,74,0.14)]",
                          item.gradientClass,
                        )}
                        aria-hidden="true"
                      >
                        {item.mark}
                      </span>
                      <span className="break-words text-center text-xs font-bold leading-tight text-navy sm:text-sm">
                        {item.country}
                      </span>
                      <span className="font-amount text-xs font-semibold tabular-nums text-brand">
                        {item.currency} · {item.dialCode}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="intl-phone"
                  className="flex items-center gap-2 text-sm font-semibold text-navy"
                >
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-[11px] font-bold text-brand">
                    2
                  </span>
                  Recipient number
                </label>
                <span className="text-xs text-navy/70">{destination.country}</span>
              </div>

              <div
                className={cn(
                  "flex h-11 items-center rounded-control border bg-canvas transition-colors focus-within:ring-2",
                  phoneError
                    ? "border-danger focus-within:ring-danger/15"
                    : "border-navy/15 focus-within:border-brand focus-within:ring-brand/15",
                )}
              >
                <span className="shrink-0 border-r border-navy/10 px-3 font-amount text-sm font-bold text-navy">
                  {destination.dialCode}
                </span>
                <input
                  id="intl-phone"
                  ref={phoneRef}
                  type="tel"
                  inputMode="tel"
                  autoComplete="off"
                  placeholder={destination.placeholder}
                  value={groupIntlPhone(phone)}
                  onChange={(event) => changePhone(event.target.value)}
                  aria-invalid={Boolean(phoneError)}
                  aria-describedby="intl-phone-hint intl-phone-error"
                  className="h-full min-w-0 flex-1 bg-transparent px-2.5 font-amount text-sm tracking-[0.03em] text-navy outline-none placeholder:text-navy/40"
                />
              </div>
              <p id="intl-phone-hint" className="mt-1.5 text-xs leading-5 text-navy/70">
                Enter the number without the country code.
              </p>
              {phoneError && (
                <p
                  id="intl-phone-error"
                  role="alert"
                  className="mt-1 text-xs font-semibold leading-5 text-danger-strong"
                >
                  {phoneError}
                </p>
              )}

              <div className="mt-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-navy">Operator</span>
                  <span className="text-xs text-navy/70">{destination.country} operators</span>
                </div>
                <div
                  role="group"
                  aria-label="Mobile operator"
                  className="flex flex-wrap gap-2"
                >
                  {destination.carriers.map((item) => {
                    const active = item.id === carrier.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => changeCarrier(item.id)}
                        aria-pressed={active}
                        className={cn(
                          "min-h-11 rounded-xl border px-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                          active
                            ? "border-brand bg-brand/[0.08] text-brand shadow-[inset_0_0_0_1px_rgba(47,47,228,0.6)]"
                            : "border-navy/15 bg-surface text-navy hover:border-brand/35",
                        )}
                      >
                        {item.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="pt-4">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="intl-amount"
                  className="flex items-center gap-2 text-sm font-semibold text-navy"
                >
                  <span className="grid size-5 place-items-center rounded-full bg-brand/10 font-amount text-[11px] font-bold text-brand">
                    3
                  </span>
                  Airtime amount
                </label>
                <span className="font-amount text-xs tabular-nums text-navy/70">
                  Rate {rateLabel}
                </span>
              </div>

              <div
                role="group"
                aria-label="Quick amounts"
                className="grid grid-cols-4 gap-2"
              >
                {destination.quickAmounts.map((item) => {
                  const active = amountLocal === item;
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => selectQuickAmount(item)}
                      aria-pressed={active}
                      className={cn(
                        "min-h-11 rounded-xl border px-1 font-amount text-xs font-bold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                        active
                          ? "border-brand bg-brand/[0.08] text-brand shadow-[inset_0_0_0_1px_rgba(47,47,228,0.6)]"
                          : "border-navy/15 bg-surface text-navy hover:border-brand/35",
                      )}
                    >
                      {formatIntlLocalAmount(destination, item)}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2">
                <div
                  className={cn(
                    "flex h-11 items-center rounded-control border bg-canvas transition-colors focus-within:ring-2",
                    amountError
                      ? "border-danger focus-within:ring-danger/15"
                      : "border-navy/15 focus-within:border-brand focus-within:ring-brand/15",
                  )}
                >
                  <span className="shrink-0 pl-3 pr-1.5 font-amount text-sm font-bold text-navy/60">
                    {localPrefix}
                  </span>
                  <input
                    id="intl-amount"
                    ref={amountRef}
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder={String(destination.quickAmounts[1] ?? destination.quickAmounts[0])}
                    value={amountInput}
                    onChange={(event) => changeAmount(event.target.value)}
                    aria-invalid={Boolean(amountError)}
                    aria-describedby="intl-amount-hint intl-amount-error"
                    className="h-full min-w-0 flex-1 bg-transparent px-1.5 font-amount text-sm font-bold tracking-[0.02em] text-navy outline-none placeholder:text-navy/40"
                  />
                </div>
                <p id="intl-amount-hint" className="mt-1.5 text-xs leading-5 text-navy/70">
                  Recipient gets {localLabel} of airtime.
                </p>
                {amountError && (
                  <p
                    id="intl-amount-error"
                    role="alert"
                    className="mt-1 text-xs font-semibold leading-5 text-danger-strong"
                  >
                    {amountError}
                  </p>
                )}
              </div>
            </div>

            <div aria-live="polite" className="mt-4 rounded-2xl border border-navy/10 bg-surface p-4">
              <div className="flex items-center justify-between gap-4 text-sm">
                <span className="text-navy/70">Country</span>
                <span className="text-right font-semibold text-navy">{destination.country}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-4 text-sm">
                <span className="text-navy/70">Operator</span>
                <span className="text-right font-semibold text-navy">{carrier.name}</span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-4 text-sm">
                <span className="text-navy/70">Recipient</span>
                <span className="font-amount text-right font-semibold tabular-nums text-navy">
                  {phoneDisplay}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-4 text-sm">
                <span className="text-navy/70">Recipient gets</span>
                <span className="font-amount font-semibold tabular-nums text-navy">
                  {localLabel}
                </span>
              </div>
              <div className="mt-2 flex items-center justify-between gap-4 text-sm">
                <span className="text-navy/70">Rate</span>
                <span className="font-amount text-right font-semibold tabular-nums text-navy">
                  {rateLabel}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-4 border-t border-navy/10 pt-3">
                <span className="text-sm font-semibold text-navy">Total to pay</span>
                <span className="font-amount text-lg font-bold tabular-nums text-navy">
                  {totalLabel}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={openReview}
              className="mt-3 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <LockKeyhole className="size-4" aria-hidden="true" />
              Send airtime
              <span className="border-l border-white/30 pl-2.5 font-amount tabular-nums">
                {totalLabel}
              </span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
            <p className="mt-2 text-center text-xs leading-5 text-navy/70">
              Confirmed with your {INTL_PIN_LENGTH}-digit PIN.
            </p>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <PurchaseWalletCard bonusNote="kept separate and not used for international top-ups." />
          <BillHistoryCard
            title="Recent top-ups"
            service="intl-airtime"
            limit={3}
            onRetry={applyRecord}
          />
          <PurchaseHelpCard
            subtitle="We're online 24/7 for failed or delayed international top-ups."
            items={[
              { icon: Globe, label: "Top up numbers abroad" },
              { icon: ShieldCheck, label: "Number and operator confirmed before payment" },
              { icon: LockKeyhole, label: "Encrypted wallet payment" },
            ]}
          />
        </div>
      </div>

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
            : undefined
        }
        backLabel="Back to payment details"
        preventClose={isBuying}
      >
        {sheetStep === "review" && (
          <div>
            <div className="rounded-2xl border border-navy/10 bg-surface p-4 text-center">
              <p className="text-xs font-medium text-navy/70">Amount to pay</p>
              <p className="mt-1 font-amount text-[26px] font-bold tabular-nums text-navy">
                {totalLabel}
              </p>
            </div>

            <div className="mt-4">
              <DetailList
                rows={[
                  { label: "Country", value: destination.country },
                  { label: "Operator", value: carrier.name },
                  { label: "Recipient", value: phoneDisplay },
                  { label: "Recipient gets", value: localLabel },
                  { label: "Rate", value: rateLabel },
                  { label: "Payment method", value: "NGN Wallet" },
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

            <button
              type="button"
              onClick={focusBuy}
              className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Edit details
            </button>

            {insufficient ? (
              <div
                role="alert"
                className="mt-2 rounded-xl border border-danger/25 bg-danger/10 p-3 text-sm text-navy"
              >
                <p className="font-semibold">
                  Add {formatNaira(shortfall.toFixed(2))} to your NGN wallet to send this top-up.
                </p>
                <p className="mt-0.5 leading-6 text-navy/75">
                  Your current balance is {formatNaira(balance.toFixed(2))}. You have not been
                  charged.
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
                className="mt-2 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-brand px-4 text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <ShieldCheck className="size-4" aria-hidden="true" />
                Proceed
              </button>
            )}
            <p className="mt-2 text-center text-xs leading-5 text-navy/70">
              Airtime is delivered to the number above.
            </p>
          </div>
        )}

        {sheetStep === "pin" && (
          <div>
            <div className="rounded-2xl border border-navy/10 bg-surface px-4 py-3 text-center">
              <p className="text-xs text-navy/70">Paying from NGN Wallet</p>
              <p className="mt-0.5 font-amount text-2xl font-bold tabular-nums text-navy">
                {totalLabel}
              </p>
              <p className="mt-0.5 text-xs leading-5 text-navy/70">
                {localLabel} airtime to {phoneDisplay}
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
                isSubmitting={isBuying}
                error={pinError}
                locked={lockout.isLocked}
                lockRemainingLabel={lockout.remainingLabel}
                submitLabel="Send airtime"
                submittingLabel="Sending airtime…"
                submitAmount={totalLabel}
                length={INTL_PIN_LENGTH}
              />
            </div>
            <p className="mt-3 text-center text-xs leading-5 text-navy/70">
              Airtime is delivered to the number above and saved in your bill history.
            </p>
          </div>
        )}

        {sheetStep === "success" && receipt && receiptDestination && (
          <div>
            <div className="flex items-center gap-3 rounded-2xl border border-success/25 bg-success/[0.07] p-3.5">
              <span
                className="grid size-10 shrink-0 place-items-center rounded-full bg-success/20 text-success-strong"
                aria-hidden="true"
              >
                <Check className="size-5" strokeWidth={2.4} />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-navy">Payment successful</p>
                <p className="mt-0.5 break-words text-xs leading-5 text-navy/70">
                  {formatIntlLocalAmount(receiptDestination, receipt.amountLocal)} airtime to{" "}
                  {receipt.phone}
                </p>
              </div>
            </div>

            <div className="mt-3">
              <DetailList
                rows={[
                  { label: "Country", value: receipt.country },
                  { label: "Operator", value: receipt.carrier },
                  { label: "Recipient", value: receipt.phone },
                  {
                    label: "Recipient gets",
                    value: formatIntlLocalAmount(receiptDestination, receipt.amountLocal),
                  },
                  { label: "Rate", value: formatIntlRate(receiptDestination) },
                  { label: "Amount paid", value: formatNaira(receipt.amountNgn) },
                  { label: "Reference", value: receipt.reference },
                  { label: "Date", value: receipt.dateLabel },
                ]}
              />
            </div>

            <p className="mt-3 rounded-xl border border-brand/15 bg-brand/[0.04] px-3 py-2.5 text-xs leading-5 text-navy/75">
              Airtime is delivered to the number above. This top-up is also saved in your bill
              history.
            </p>

            <button
              type="button"
              onClick={closeSheet}
              className="mt-3 inline-flex min-h-12 w-full items-center justify-center rounded-control bg-brand px-4 text-sm font-bold text-white transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Done
            </button>
          </div>
        )}
      </Sheet>
    </div>
  );
}
