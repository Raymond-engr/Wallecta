"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  Banknote,
  Building2,
  Check,
  Copy,
  Delete,
  LockKeyhole,
  ShieldCheck,
  ShoppingBag,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { BackButton } from "@/components/app/back-button";
import { EmptyState, ErrorFallback } from "@/components/app/state-notice";
import { FieldError } from "@/components/ui/field-error";
import { normaliseApiError } from "@/lib/api-error";
import { useIdempotencyKey } from "@/lib/idempotency";
import { formatNaira } from "@/lib/money";
import { withPin } from "@/lib/pin-vault";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { giftCardSchema } from "@/lib/validations/gift-card";
import { useGetGiftCardRatesQuery } from "@/store/api/publicApi";
import {
  useBuyGiftCardMutation,
  useSellGiftCardMutation,
} from "@/store/api/servicesApi";
import type {
  BuyGiftCardReceipt,
  GiftCardBrandId,
  GiftCardPayoutDestination,
  GiftCardRateItem,
} from "@/types/api/services";
import { BrandLogo, GiftCardTile } from "./brand-logo";

type Side = "buy" | "sell";
type FieldName =
  | "brandId"
  | "country"
  | "amountUsd"
  | "cardCode"
  | "bankCode"
  | "accountNumber";
type FieldErrors = Partial<Record<FieldName, string>>;
type SheetStep = "closed" | "review" | "pin" | "receipt";

const FIELD_ORDER: FieldName[] = [
  "brandId",
  "country",
  "amountUsd",
  "cardCode",
  "bankCode",
  "accountNumber",
];

const sides = [
  { id: "buy" as const, label: "Buy Gift Card", icon: ShoppingBag },
  { id: "sell" as const, label: "Sell Gift Card", icon: Banknote },
];

const countries = [
  { id: "United States", label: "US (USD)", flag: "/images/gift-cards/flags/us.png" },
  { id: "United Kingdom", label: "UK (GBP)", flag: "/images/gift-cards/flags/uk.png" },
  { id: "Canada", label: "CA (CAD)", flag: "/images/gift-cards/flags/ca.png" },
  { id: "Europe", label: "EU (EUR)", flag: "/images/gift-cards/flags/eu.png" },
];

const nigerianBanks = [
  { code: "058", name: "GTBank" },
  { code: "044", name: "Access Bank" },
  { code: "057", name: "Zenith Bank" },
  { code: "011", name: "First Bank" },
  { code: "033", name: "UBA" },
  { code: "50211", name: "Kuda Microfinance Bank" },
  { code: "999992", name: "OPay" },
  { code: "999991", name: "PalmPay" },
];

export function GiftCardPanel() {
  const {
    data: ratesRes,
    isLoading: ratesLoading,
    isError: ratesError,
    refetch: refetchRates,
  } = useGetGiftCardRatesQuery();
  const [buyGiftCard, { isLoading: isBuying }] = useBuyGiftCardMutation();
  const [sellGiftCard, { isLoading: isSelling }] = useSellGiftCardMutation();
  const idempotencyKey = useIdempotencyKey();

  const rates = useMemo<GiftCardRateItem[]>(() => ratesRes?.data ?? [], [ratesRes]);

  const [side, setSide] = useState<Side>("buy");
  const [brandId, setBrandId] = useState<GiftCardBrandId>("amazon");
  const [brandPage, setBrandPage] = useState(0);
  const [brandPageSize, setBrandPageSize] = useState(6);
  const [country, setCountry] = useState("United States");
  const [amountUsd, setAmountUsd] = useState("50");
  const [cardCode, setCardCode] = useState("");
  const [payoutDestination, setPayoutDestination] =
    useState<GiftCardPayoutDestination>("WALLET");
  const [bankCode, setBankCode] = useState("058");
  const [accountNumber, setAccountNumber] = useState("");

  const [errors, setErrors] = useState<FieldErrors>({});
  const [sheetStep, setSheetStep] = useState<SheetStep>("closed");
  const [pinDigits, setPinDigits] = useState<string[]>(["", "", "", ""]);
  const [pinError, setPinError] = useState("");
  const [receipt, setReceipt] = useState<BuyGiftCardReceipt | null>(null);
  const [copiedField, setCopiedField] = useState<"ecode" | "pin" | null>(null);
  const pinRefs = useRef<Array<HTMLInputElement | null>>([]);

  const selectedRate = useMemo(
    () => rates.find((r) => r.brandId === brandId) ?? rates[0],
    [rates, brandId],
  );

  const unitRateNgn = selectedRate
    ? side === "buy"
      ? selectedRate.buyRateNgn
      : selectedRate.userRateNgn
    : "0.00";

  const parsedUsd = /^\d+(\.\d{1,2})?$/.test(amountUsd.trim())
    ? Number(amountUsd.trim())
    : 0;

  const totalNgn = useMemo(() => {
    const rateNum = Number(unitRateNgn);
    if (!parsedUsd || !rateNum) return "0.00";
    return (parsedUsd * rateNum).toFixed(2);
  }, [parsedUsd, unitRateNgn]);

  const formattedTotalNgn = formatNaira(totalNgn);
  const formattedUnitRate = formatNaira(unitRateNgn, { decimals: 0 });
  const denominations = selectedRate?.denominationsUsd ?? [25, 50, 100, 200];
  const isSubmitting = isBuying || isSelling;

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => {
      setBrandPageSize(mq.matches ? 8 : 6);
      setBrandPage(0);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const brandPages = useMemo(() => {
    const pages: GiftCardRateItem[][] = [];
    for (let i = 0; i < rates.length; i += brandPageSize) {
      pages.push(rates.slice(i, i + brandPageSize));
    }
    return pages;
  }, [rates, brandPageSize]);

  const currentBrands = brandPages[brandPage] ?? brandPages[0] ?? [];

  useEffect(() => {
    if (sheetStep === "closed") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSheetStep("closed");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [sheetStep]);

  useEffect(() => {
    if (sheetStep === "pin" && window.matchMedia("(min-width: 640px)").matches) {
      setTimeout(() => pinRefs.current[0]?.focus(), 50);
    }
  }, [sheetStep]);

  function clearError(name: FieldName) {
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  }

  function changeSide(next: Side) {
    setSide(next);
    setErrors({});
    idempotencyKey.renew();
  }

  function selectBrand(next: GiftCardBrandId) {
    setBrandId(next);
    clearError("brandId");
    idempotencyKey.renew();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const payload =
      side === "buy"
        ? { side, brandId, country, amountUsd }
        : {
            side,
            brandId,
            country,
            amountUsd,
            cardCode,
            payoutDestination,
            bankCode,
            accountNumber,
          };

    const result = giftCardSchema.safeParse(payload);
    if (!result.success) {
      const fieldErrors: Record<string, string[] | undefined> = z.flattenError(
        result.error,
      ).fieldErrors;
      setErrors({
        brandId: fieldErrors.brandId?.[0],
        country: fieldErrors.country?.[0],
        amountUsd: fieldErrors.amountUsd?.[0],
        cardCode: fieldErrors.cardCode?.[0],
        bankCode: fieldErrors.bankCode?.[0],
        accountNumber: fieldErrors.accountNumber?.[0],
      });
      const firstInvalid = FIELD_ORDER.find((name) => fieldErrors[name]?.length);
      if (firstInvalid) document.getElementById(firstInvalid)?.focus();
      return;
    }

    setErrors({});
    setPinDigits(["", "", "", ""]);
    setPinError("");
    setSheetStep("review");
  }

  function handlePinChange(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    const next = [...pinDigits];
    next[index] = digit;
    setPinDigits(next);
    if (pinError) setPinError("");
    if (digit && index < 3) {
      pinRefs.current[index + 1]?.focus();
    }
  }

  function handlePinKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Backspace" && !pinDigits[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    }
  }

  function pressNumpad(key: string) {
    if (pinError) setPinError("");
    if (key === "clear") {
      setPinDigits(["", "", "", ""]);
      return;
    }
    if (key === "back") {
      const lastFilled = [...pinDigits].reverse().findIndex((d) => d !== "");
      if (lastFilled !== -1) {
        const idx = 3 - lastFilled;
        const next = [...pinDigits];
        next[idx] = "";
        setPinDigits(next);
      }
      return;
    }
    const firstEmpty = pinDigits.findIndex((d) => d === "");
    if (firstEmpty !== -1) {
      const next = [...pinDigits];
      next[firstEmpty] = key;
      setPinDigits(next);
    }
  }

  async function handleConfirmOrder() {
    const pin = pinDigits.join("");
    if (pin.length < 4) {
      setPinError("Enter your 4-digit transaction PIN");
      return;
    }

    try {
      if (side === "buy") {
        const res = await withPin(pin, () =>
          buyGiftCard({
            brandId,
            country,
            amountUsd: parsedUsd,
            idempotencyKey: idempotencyKey.get(),
          }).unwrap(),
        );
        setPinDigits(["", "", "", ""]);
        idempotencyKey.renew();
        setReceipt(res.data);
        setSheetStep("receipt");
        toast.success(res.message);
      } else {
        const res = await withPin(pin, () =>
          sellGiftCard({
            cardType: "ECODE",
            brandId,
            country,
            amountUsd: parsedUsd,
            cardCode: cardCode.trim(),
            payoutDestination,
            bankCode: payoutDestination === "BANK" ? bankCode : undefined,
            accountNumber: payoutDestination === "BANK" ? accountNumber.trim() : undefined,
            idempotencyKey: idempotencyKey.get(),
          }).unwrap(),
        );
        setPinDigits(["", "", "", ""]);
        setCardCode("");
        setSheetStep("closed");
        idempotencyKey.renew();
        toast.success(res.message);
      }
    } catch (err) {
      setPinDigits(["", "", "", ""]);
      const normalized = normaliseApiError(err);
      if (normalized.code === "DUPLICATE_IDEMPOTENCY") {
        setSheetStep("closed");
        idempotencyKey.renew();
        toast.success("Already processed.");
        return;
      }
      if (normalized.code === "INVALID_PIN") {
        setPinError(
          `Wrong PIN.${normalized.remainingAttempts !== undefined ? ` ${normalized.remainingAttempts} attempts left.` : ""}`,
        );
        return;
      }
      if (normalized.code === "PIN_LOCKED") {
        setPinError(normalized.message);
        return;
      }
      toast.error(normalized.message);
    }
  }

  async function copyCode(field: "ecode" | "pin", value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      toast.error("Could not copy to clipboard");
    }
  }

  const selectedBankName =
    nigerianBanks.find((b) => b.code === bankCode)?.name ?? "Selected Bank";

  return (
    <>
      <section aria-label="Buy or sell gift cards" className={cn(card, "p-4 sm:p-5")}>
        {/* Segmented Buy / Sell Switch */}
        <div
          role="tablist"
          aria-label="Gift card action"
          className="grid grid-cols-2 gap-1 rounded-2xl border border-navy/10 bg-surface p-1"
        >
          {sides.map(({ id, label, icon: Icon }) => {
            const active = side === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => changeSide(id)}
                className={cn(
                  "flex h-10 items-center justify-center gap-2 rounded-xl text-xs font-bold transition-all sm:text-sm",
                  active
                    ? "bg-canvas text-navy shadow-[0_1px_3px_rgba(6,6,74,0.08),0_1px_2px_rgba(6,6,74,0.04)]"
                    : "text-navy/60 hover:text-navy",
                )}
              >
                <Icon className={cn("size-4", active ? "text-brand" : "text-navy/50")} aria-hidden />
                {label}
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-xs font-medium text-navy/70">
          Digital e-codes only. Instant delivery and automated verification.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-4">
          {/* Brand Grid */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-navy">Select Brand</span>
              {selectedRate && (
                <span className="font-amount text-xs font-bold tabular-nums text-brand">
                  {formattedUnitRate} per $1
                </span>
              )}
            </div>

            {ratesLoading && rates.length === 0 ? (
              <div className="grid grid-cols-3 gap-2 md:grid-cols-4 md:gap-2.5">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="h-[84px] animate-pulse rounded-2xl bg-navy/5" />
                ))}
              </div>
            ) : ratesError && rates.length === 0 ? (
              <ErrorFallback
                compact
                title="Unable to load gift card rates"
                onRetry={() => refetchRates()}
              />
            ) : rates.length === 0 ? (
              <EmptyState
                compact
                imageSrc="/images/gift-cards/empty-orders.png"
                imageAlt="No gift card brands available"
                title="No gift card brands available"
                description="Check back shortly for supported gift card rates."
              />
            ) : (
              <>
                <div id="brandId" className="grid grid-cols-3 gap-2 md:grid-cols-4 md:gap-2.5">
                  {currentBrands.map((item) => (
                    <GiftCardTile
                      key={item.id}
                      brandId={item.brandId}
                      brandName={item.brandName}
                      ratePerUsd={side === "buy" ? item.buyRateNgn : item.userRateNgn}
                      active={brandId === item.brandId}
                      onSelect={() => selectBrand(item.brandId)}
                    />
                  ))}
                </div>

                {brandPages.length > 1 && (
                  <div
                    className="mt-3 flex items-center justify-center gap-2"
                    role="tablist"
                    aria-label="Gift card brand pages"
                  >
                    {brandPages.map((_, idx) => {
                      const active = idx === brandPage;
                      return (
                        <button
                          key={idx}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={`Gift card brands page ${idx + 1}`}
                          onClick={() => setBrandPage(idx)}
                          className={cn(
                            "grid place-items-center rounded-full font-amount text-[11px] font-bold transition-all",
                            active
                              ? "size-[26px] bg-brand text-white shadow-sm"
                              : "size-[22px] border border-navy/15 bg-surface text-navy/70 hover:border-brand/40",
                          )}
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}
            <FieldError id="brandId-error" message={errors.brandId} className="mt-1 text-xs" />
          </div>

          {/* Region Picker */}
          <div>
            <span className="mb-2 block text-xs font-semibold text-navy">Card Region</span>
            <div
              id="country"
              className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-4 sm:overflow-visible sm:pb-0"
            >
              {countries.map((c) => {
                const active = country === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setCountry(c.id);
                      clearError("country");
                      idempotencyKey.renew();
                    }}
                    className={cn(
                      "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-colors sm:px-2.5",
                      active
                        ? "border-brand bg-brand/10 text-brand"
                        : "border-navy/10 bg-surface text-navy hover:border-brand/30",
                    )}
                  >
                    <Image
                      src={c.flag}
                      alt=""
                      width={18}
                      height={18}
                      className="size-[18px] shrink-0 rounded-full object-cover"
                    />
                    <span>{c.label}</span>
                  </button>
                );
              })}
            </div>
            <FieldError id="country-error" message={errors.country} className="mt-1 text-xs" />
          </div>

          {/* USD Denomination */}
          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-navy">
                {side === "buy" ? "Select Denomination (USD)" : "Card Value (USD)"}
              </span>
              <span className="font-amount text-[11px] font-medium tabular-nums text-navy/70">
                ${selectedRate?.minUsd ?? 10} to ${selectedRate?.maxUsd ?? 500}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {denominations.map((preset) => {
                const active = amountUsd === String(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setAmountUsd(String(preset));
                      clearError("amountUsd");
                      idempotencyKey.renew();
                    }}
                    className={cn(
                      "h-11 rounded-xl border font-amount text-xs font-bold tabular-nums transition-colors sm:text-sm",
                      active
                        ? "border-brand bg-brand/10 text-brand"
                        : "border-navy/10 bg-surface text-navy hover:border-brand/30",
                    )}
                  >
                    ${preset}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex h-11 items-center gap-2 rounded-xl border border-navy/15 bg-canvas px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
              <span className="font-amount text-sm font-bold text-navy/65">$</span>
              <input
                id="amountUsd"
                type="number"
                inputMode="decimal"
                value={amountUsd}
                aria-invalid={Boolean(errors.amountUsd)}
                aria-describedby={errors.amountUsd ? "amountUsd-error" : undefined}
                onChange={(e) => {
                  setAmountUsd(e.target.value);
                  clearError("amountUsd");
                  idempotencyKey.renew();
                }}
                placeholder="Enter USD amount ($10 to $500)"
                className="w-full min-w-0 bg-transparent font-amount text-sm font-bold text-navy outline-none placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:text-navy/60"
              />
            </div>
            <FieldError id="amountUsd-error" message={errors.amountUsd} className="mt-1 text-xs" />
          </div>

          {/* Sell-only: E-code Input + Payout Destination */}
          {side === "sell" && (
            <>
              <div>
                <label htmlFor="cardCode" className="mb-1.5 block text-xs font-semibold text-navy">
                  Gift Card E-Code
                </label>
                <input
                  id="cardCode"
                  type="text"
                  autoComplete="off"
                  value={cardCode}
                  aria-invalid={Boolean(errors.cardCode)}
                  aria-describedby={errors.cardCode ? "cardCode-error" : undefined}
                  onChange={(e) => {
                    setCardCode(e.target.value.toUpperCase());
                    clearError("cardCode");
                    idempotencyKey.renew();
                  }}
                  placeholder="Enter e-code (e.g. AQ7X-9921-KLMN-4410)"
                  className="h-11 w-full rounded-xl border border-navy/15 bg-canvas px-3 font-amount text-sm font-bold tracking-wide text-navy outline-none placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-navy/60 focus:border-brand focus:ring-2 focus:ring-brand/15"
                />
                <FieldError id="cardCode-error" message={errors.cardCode} className="mt-1 text-xs" />
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold text-navy">
                  Payout Destination
                </span>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[
                    {
                      id: "WALLET" as const,
                      title: "Platform NGN Wallet",
                      subtitle: "Instant credit after verification",
                      icon: Wallet,
                    },
                    {
                      id: "BANK" as const,
                      title: "Direct Bank Payout",
                      subtitle: "Sent straight to your bank account",
                      icon: Building2,
                    },
                  ].map(({ id, title, subtitle, icon: Icon }) => {
                    const active = payoutDestination === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setPayoutDestination(id);
                          clearError("bankCode");
                          clearError("accountNumber");
                          idempotencyKey.renew();
                        }}
                        className={cn(
                          "flex items-start gap-2.5 rounded-2xl border p-3 text-left transition-colors",
                          active
                            ? "border-brand bg-brand/8"
                            : "border-navy/10 bg-surface hover:border-brand/30",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl",
                            active ? "bg-brand text-white" : "bg-canvas text-brand",
                          )}
                        >
                          <Icon className="size-4" aria-hidden />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-navy">{title}</span>
                          <span className="block text-xs text-navy/70">{subtitle}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {payoutDestination === "BANK" && (
                  <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="bankCode" className="mb-1 block text-xs font-semibold text-navy">
                        Bank
                      </label>
                      <select
                        id="bankCode"
                        value={bankCode}
                        onChange={(e) => {
                          setBankCode(e.target.value);
                          clearError("bankCode");
                          idempotencyKey.renew();
                        }}
                        className="h-11 w-full rounded-xl border border-navy/15 bg-canvas px-3 text-xs font-semibold text-navy outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                      >
                        {nigerianBanks.map((bank) => (
                          <option key={bank.code} value={bank.code}>
                            {bank.name}
                          </option>
                        ))}
                      </select>
                      <FieldError id="bankCode-error" message={errors.bankCode} className="mt-1 text-xs" />
                    </div>

                    <div>
                      <label
                        htmlFor="accountNumber"
                        className="mb-1 block text-xs font-semibold text-navy"
                      >
                        Account Number
                      </label>
                      <input
                        id="accountNumber"
                        type="text"
                        inputMode="numeric"
                        maxLength={10}
                        value={accountNumber}
                        aria-invalid={Boolean(errors.accountNumber)}
                        onChange={(e) => {
                          setAccountNumber(e.target.value.replace(/\D/g, "").slice(0, 10));
                          clearError("accountNumber");
                          idempotencyKey.renew();
                        }}
                        placeholder="0123456789"
                        className="h-11 w-full rounded-xl border border-navy/15 bg-canvas px-3 font-amount text-sm font-bold tabular-nums text-navy outline-none placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:text-navy/60 focus:border-brand focus:ring-2 focus:ring-brand/15"
                      />
                      <FieldError
                        id="accountNumber-error"
                        message={errors.accountNumber}
                        className="mt-1 text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Instant NGN Total Summary */}
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-brand/15 bg-surface px-4 py-3">
            <div>
              <p className="text-xs font-medium text-navy/70">
                {side === "buy" ? "Total to Pay" : "Estimated Payout"}
              </p>
              <p className="font-amount text-xs font-semibold tabular-nums text-navy/80">
                Rate: {formattedUnitRate} per $1
              </p>
            </div>
            <p className="font-amount text-xl font-bold tabular-nums text-navy">
              {parsedUsd > 0 ? formattedTotalNgn : "₦0.00"}
            </p>
          </div>

          <button
            type="submit"
            className="mt-1 flex h-12 w-full items-center justify-center rounded-2xl bg-brand text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover"
          >
            {side === "buy" ? "Buy Gift Card" : "Sell Gift Card"}
            {parsedUsd > 0 ? ` (${formattedTotalNgn})` : ""}
          </button>
        </form>
      </section>

      {/* Review, PIN & Receipt Bottom Sheet */}
      {sheetStep !== "closed" && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-navy/45 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => setSheetStep("closed")}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={
              sheetStep === "review"
                ? "Confirm gift card order"
                : sheetStep === "pin"
                  ? "Enter transaction PIN"
                  : "Gift card e-code ready"
            }
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-[24px] border border-navy/10 bg-canvas px-5 pb-6 pt-3 shadow-[0_-12px_36px_rgba(6,6,74,0.2)] sm:rounded-[24px]"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-navy/15 sm:hidden" aria-hidden />

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {sheetStep === "pin" && (
                  <BackButton ariaLabel="Back to details" onClick={() => setSheetStep("review")} />
                )}
                <h2 className="text-base font-bold text-navy">
                  {sheetStep === "review"
                    ? "Confirm Order"
                    : sheetStep === "pin"
                      ? "Enter Transaction PIN"
                      : "E-Code Ready"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSheetStep("closed")}
                aria-label="Close"
                className="grid size-8 place-items-center rounded-full bg-surface text-navy hover:bg-brand/10"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            {sheetStep === "review" && (
              <div className="mt-4 space-y-4">
                <div className="rounded-2xl border border-navy/10 bg-surface p-4 text-center">
                  <p className="text-xs font-medium text-navy/70">
                    {side === "buy" ? "Amount to Pay" : "You Receive"}
                  </p>
                  <p className="mt-1 font-amount text-2xl font-bold tabular-nums text-navy">
                    {formattedTotalNgn}
                  </p>
                </div>

                <dl className="divide-y divide-navy/10 rounded-2xl border border-navy/10 bg-canvas px-4 text-xs">
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-navy/70">Order Type</dt>
                    <dd className="font-semibold text-navy">
                      {side === "buy" ? "Buy E-Code" : "Sell E-Code"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-navy/70">Brand</dt>
                    <dd className="flex items-center gap-2 font-semibold text-navy">
                      {selectedRate && (
                        <BrandLogo
                          brandId={selectedRate.brandId}
                          brandName={selectedRate.brandName}
                          className="size-6 rounded-lg"
                        />
                      )}
                      {selectedRate?.brandName ?? brandId} ({country})
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-navy/70">Card Value</dt>
                    <dd className="font-amount font-bold tabular-nums text-navy">${parsedUsd}</dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-navy/70">Exchange Rate</dt>
                    <dd className="font-amount font-bold tabular-nums text-navy">
                      {formattedUnitRate} per $1
                    </dd>
                  </div>
                  {side === "sell" && (
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-navy/70">Payout To</dt>
                      <dd className="font-semibold text-navy">
                        {payoutDestination === "WALLET"
                          ? "Platform NGN Wallet"
                          : `${selectedBankName} (${accountNumber})`}
                      </dd>
                    </div>
                  )}
                </dl>

                <button
                  type="button"
                  onClick={() => setSheetStep("pin")}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover"
                >
                  <ShieldCheck className="size-4" aria-hidden />
                  Proceed
                </button>
              </div>
            )}

            {sheetStep === "pin" && (
              <div className="mt-4 space-y-4">
                <p className="text-xs text-navy/70">
                  Enter your 4-digit PIN to {side === "buy" ? "pay" : "confirm"}{" "}
                  <strong className="font-amount text-navy">{formattedTotalNgn}</strong> for{" "}
                  <strong className="text-navy">
                    {selectedRate?.brandName ?? brandId} (${parsedUsd})
                  </strong>
                  .
                </p>

                {/* Mobile visual PIN slots */}
                <div className="grid grid-cols-4 gap-3 px-4 sm:hidden" aria-label="4-digit PIN display">
                  {pinDigits.map((digit, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "grid h-12 place-items-center rounded-xl border bg-surface font-amount text-xl font-bold text-navy",
                        digit ? "border-brand bg-brand/8" : "border-navy/20",
                      )}
                    >
                      {digit ? "•" : ""}
                    </div>
                  ))}
                </div>

                {/* Desktop PIN inputs */}
                <div className="hidden grid-cols-4 gap-3 px-4 sm:grid">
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
                      className="h-12 w-full rounded-xl border border-navy/20 bg-surface text-center font-amount text-lg font-bold text-navy outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
                    />
                  ))}
                </div>

                {pinError && (
                  <p className="text-center text-xs font-medium text-danger-strong">{pinError}</p>
                )}

                {/* Custom Mobile Numpad */}
                <div className="grid grid-cols-3 gap-2 sm:hidden" role="group" aria-label="PIN keypad">
                  {["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"].map(
                    (key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => pressNumpad(key)}
                        aria-label={
                          key === "back" ? "Backspace" : key === "clear" ? "Clear PIN" : `Digit ${key}`
                        }
                        className={cn(
                          "grid h-12 place-items-center rounded-xl font-amount text-base font-bold transition-colors active:scale-95",
                          key === "clear" || key === "back"
                            ? "bg-canvas text-xs font-semibold text-navy/75 hover:bg-surface"
                            : "border border-navy/10 bg-surface text-navy hover:bg-brand/10",
                        )}
                      >
                        {key === "back" ? (
                          <Delete className="size-5" aria-hidden />
                        ) : key === "clear" ? (
                          "Clear"
                        ) : (
                          key
                        )}
                      </button>
                    ),
                  )}
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleConfirmOrder}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover disabled:opacity-60"
                >
                  <LockKeyhole className="size-4" aria-hidden />
                  {isSubmitting
                    ? "Processing..."
                    : side === "buy"
                      ? `Confirm & Pay ${formattedTotalNgn}`
                      : "Confirm & Submit Sale"}
                </button>
              </div>
            )}

            {sheetStep === "receipt" && receipt && (
              <div className="mt-4 space-y-4">
                <div className="rounded-2xl border border-success/25 bg-success/10 p-4 text-center">
                  <p className="text-xs font-semibold text-success-strong">
                    {receipt.brandName} (${receipt.amountUsd}) E-Code Delivered
                  </p>
                  <p className="mt-1 font-amount text-lg font-bold tabular-nums text-navy">
                    Ref: {receipt.reference}
                  </p>
                </div>

                <div className="space-y-2.5 rounded-2xl border border-navy/10 bg-surface p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-navy/70">Gift Card Code</p>
                      <p className="truncate font-amount text-sm font-bold tracking-wide text-navy">
                        {receipt.ecode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyCode("ecode", receipt.ecode)}
                      className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-brand/20 bg-canvas px-3 text-xs font-semibold text-brand hover:bg-brand/10"
                    >
                      {copiedField === "ecode" ? (
                        <>
                          <Check className="size-3.5" aria-hidden /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="size-3.5" aria-hidden /> Copy
                        </>
                      )}
                    </button>
                  </div>

                  {receipt.pin && (
                    <div className="flex items-center justify-between gap-2 border-t border-navy/10 pt-2.5">
                      <div>
                        <p className="text-xs font-medium text-navy/70">Card PIN</p>
                        <p className="font-amount text-sm font-bold tabular-nums text-navy">
                          {receipt.pin}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyCode("pin", receipt.pin ?? "")}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-brand/20 bg-canvas px-3 text-xs font-semibold text-brand hover:bg-brand/10"
                      >
                        {copiedField === "pin" ? (
                          <>
                            <Check className="size-3.5" aria-hidden /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="size-3.5" aria-hidden /> Copy
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setSheetStep("closed")}
                  className="flex h-11 w-full items-center justify-center rounded-2xl bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-hover"
                >
                  Done
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
