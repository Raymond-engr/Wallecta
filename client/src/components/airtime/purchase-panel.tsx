"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ArrowLeft, Delete, LockKeyhole, ShieldCheck, Smartphone, Wifi, X } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { FieldError } from "@/components/ui/field-error";
import { normaliseApiError } from "@/lib/api-error";
import { useIdempotencyKey } from "@/lib/idempotency";
import { formatNaira } from "@/lib/money";
import { withPin } from "@/lib/pin-vault";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { purchaseSchema } from "@/lib/validations/airtime";
import {
  useGetDataPlansQuery,
  useGetSavedNumbersQuery,
  usePayBillMutation,
} from "@/store/api/servicesApi";
import type { DataPlanItem } from "@/types/api/services";
import {
  airtimePresets,
  dataPlans as fallbackDataPlans,
  networkById,
  networks,
  savedNumbers as fallbackSavedNumbers,
  type NetworkId,
} from "./data";
import { NetworkLogo } from "./network-logo";

type Tab = "airtime" | "data";
type FieldName = "network" | "phone" | "amount" | "plan";
type FieldErrors = Partial<Record<FieldName, string>>;
type SheetStep = "closed" | "review" | "pin";

const FIELD_ORDER: FieldName[] = ["network", "phone", "amount", "plan"];
const tabs = [
  { id: "airtime" as const, label: "Airtime", icon: Smartphone },
  { id: "data" as const, label: "Data", icon: Wifi },
];

const naira = (value: number) => `₦${value.toLocaleString("en-US")}`;

/**
 * Builds pages for the data plan carousel (4 items = 2x2 on mobile, 6 items = 3x2 on md+ desktop):
 * Page 1 = user's recent plans (backfilled to pageSize with lowest-priced plans).
 * Pages 2+ = remaining plans sorted by price ascending.
 */
function buildPlanPages(allPlans: DataPlanItem[], network: NetworkId, pageSize: number): DataPlanItem[][] {
  const networkPlans = allPlans.filter((p) => p.network === network);
  const recent = networkPlans.filter((p) => p.recent);
  const others = networkPlans
    .filter((p) => !p.recent)
    .sort((a, b) => Number(a.priceNgn) - Number(b.priceNgn));

  const page1 = [...recent, ...others.slice(0, Math.max(0, pageSize - recent.length))].slice(0, pageSize);
  const page1Ids = new Set(page1.map((p) => p.id));
  const rest = others.filter((p) => !page1Ids.has(p.id));

  const pages: DataPlanItem[][] = [page1];
  for (let i = 0; i < rest.length; i += pageSize) {
    pages.push(rest.slice(i, i + pageSize));
  }
  return pages;
}

type Props = { initialTab: Tab; initialNetwork: NetworkId; initialPlan: string };

export function PurchasePanel({ initialTab, initialNetwork, initialPlan }: Props) {
  const { data: plansRes } = useGetDataPlansQuery();
  const { data: savedNumbersRes } = useGetSavedNumbersQuery();
  const [payBill, { isLoading: isPaying }] = usePayBillMutation();
  const idempotencyKey = useIdempotencyKey();

  const allPlans: DataPlanItem[] = useMemo(
    () =>
      plansRes?.data ??
      fallbackDataPlans.map((p) => ({
        id: p.id,
        network: p.network,
        size: p.size,
        validity: p.validity,
        priceNgn: p.priceNum.toFixed(2),
        recent: p.recent,
      })),
    [plansRes],
  );
  const recentNumbers = savedNumbersRes?.data ?? fallbackSavedNumbers;

  const [tab, setTab] = useState<Tab>(initialTab);
  const [network, setNetwork] = useState<NetworkId>(initialNetwork);
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("1000");
  const [planPage, setPlanPage] = useState(0);
  const [pageSize, setPageSize] = useState(4);
  const [plan, setPlan] = useState(() => {
    if (initialPlan) return initialPlan;
    const pages = buildPlanPages(allPlans, initialNetwork, 4);
    return pages[0]?.[0]?.id ?? "";
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [sheetStep, setSheetStep] = useState<SheetStep>("closed");
  const [pinDigits, setPinDigits] = useState<string[]>(["", "", "", ""]);
  const [pinError, setPinError] = useState("");
  const pinRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => {
      setPageSize(mq.matches ? 6 : 4);
      setPlanPage(0);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const selectedNetwork = networkById[network];
  const planPages = useMemo(
    () => buildPlanPages(allPlans, network, pageSize),
    [allPlans, network, pageSize],
  );
  const currentPlans = planPages[planPage] ?? planPages[0] ?? [];
  const selectedPlanObj = useMemo(
    () => allPlans.find((p) => p.id === plan) ?? planPages[0]?.[0],
    [allPlans, plan, planPages],
  );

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

  function changeTab(next: Tab) {
    setTab(next);
    setErrors({});
    idempotencyKey.renew();
  }

  function selectNetwork(next: NetworkId) {
    setNetwork(next);
    setPlanPage(0);
    const nextPages = buildPlanPages(allPlans, next, pageSize);
    setPlan(nextPages[0]?.[0]?.id ?? "");
    clearError("network");
    clearError("plan");
    idempotencyKey.renew();
  }

  function fillSaved(savedPhone: string, savedNet: NetworkId) {
    setPhone(savedPhone);
    selectNetwork(savedNet);
    clearError("phone");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = purchaseSchema.safeParse({ kind: tab, network, phone, amount, plan });
    if (!result.success) {
      const fieldErrors: Record<string, string[] | undefined> = z.flattenError(result.error).fieldErrors;
      setErrors({
        network: fieldErrors.network?.[0],
        phone: fieldErrors.phone?.[0],
        amount: fieldErrors.amount?.[0],
        plan: fieldErrors.plan?.[0],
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

  async function handleConfirmPay() {
    const pin = pinDigits.join("");
    if (pin.length < 4) {
      setPinError("Enter your 4-digit transaction PIN");
      return;
    }

    try {
      const res = await withPin(pin, () =>
        payBill({
          kind: tab,
          network,
          phone,
          amountNgn: tab === "airtime" ? Number(amount).toFixed(2) : selectedPlanObj?.priceNgn,
          planId: tab === "data" ? selectedPlanObj?.id : undefined,
          idempotencyKey: idempotencyKey.get(),
        }).unwrap(),
      );
      setPinDigits(["", "", "", ""]);
      setSheetStep("closed");
      idempotencyKey.renew();
      toast.success(res.message);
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

  const displayPrice =
    tab === "airtime"
      ? amount && Number(amount) > 0
        ? naira(Number(amount))
        : ""
      : selectedPlanObj
        ? formatNaira(selectedPlanObj.priceNgn, { decimals: 0 })
        : "";

  return (
    <>
      <section id="purchase" aria-label="Buy airtime or data" className={cn(card, "p-4 sm:p-5")}>
        {/* Segmented Switch */}
        <div role="tablist" aria-label="Purchase type" className="grid grid-cols-2 gap-1 rounded-2xl border border-navy/10 bg-surface p-1">
          {tabs.map(({ id, label, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => changeTab(id)}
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

        <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-4">
          {/* Recent Numbers */}
          <div>
            <p className="mb-2 text-xs font-semibold text-navy">Recent Numbers</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {recentNumbers.map((item) => {
                const net = networkById[item.network];
                return (
                  <button
                    key={item.phone}
                    type="button"
                    onClick={() => fillSaved(item.phone, item.network)}
                    className="inline-flex shrink-0 items-center gap-2 rounded-full border border-brand/15 bg-surface px-3 py-1.5 text-[11px] font-semibold text-navy transition-colors hover:bg-brand/10"
                  >
                    <NetworkLogo network={net} className="size-4 rounded-full" />
                    <span className="font-amount tabular-nums">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4-Column Network Grid */}
          <div>
            <p className="mb-2 text-xs font-semibold text-navy">Select Network</p>
            <div id="network" className="grid grid-cols-4 gap-2">
              {networks.map((item) => {
                const active = network === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => selectNetwork(item.id)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-2xl border px-1 py-2.5 transition-all",
                      active
                        ? "border-brand bg-brand/8 shadow-[0_2px_10px_rgba(47,47,228,0.1)]"
                        : "border-navy/10 bg-surface hover:border-brand/30",
                    )}
                  >
                    <NetworkLogo network={item} className="size-8 rounded-full" />
                    <span className="text-[11px] font-bold text-navy">{item.name}</span>
                  </button>
                );
              })}
            </div>
            <FieldError id="network-error" message={errors.network} className="mt-1 text-xs" />
          </div>

          {/* Phone Number */}
          <div>
            <label htmlFor="phone" className="mb-1.5 block text-xs font-semibold text-navy">
              Phone Number
            </label>
            <div className="flex h-11 items-center gap-2.5 rounded-xl border border-navy/15 bg-canvas px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
              <span className="border-r border-navy/10 pr-2.5 text-xs font-bold text-navy/65">+234</span>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                value={phone}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "phone-error" : undefined}
                onChange={(e) => {
                  setPhone(e.target.value);
                  clearError("phone");
                  idempotencyKey.renew();
                }}
                placeholder="0801 234 5678"
                className="w-full min-w-0 bg-transparent font-amount text-sm font-bold text-navy outline-none placeholder:font-sans placeholder:font-normal placeholder:text-navy/60"
              />
            </div>
            <FieldError id="phone-error" message={errors.phone} className="mt-1 text-xs" />
          </div>

          {/* Airtime Quick Amounts OR Data 4-Item Carousel */}
          {tab === "airtime" ? (
            <div>
              <span className="mb-2 block text-xs font-semibold text-navy">Select Amount</span>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {airtimePresets.map((preset) => {
                  const active = amount === String(preset);
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setAmount(String(preset));
                        clearError("amount");
                        idempotencyKey.renew();
                      }}
                      className={cn(
                        "h-11 rounded-xl border font-amount text-xs font-bold tabular-nums transition-colors sm:text-sm",
                        active
                          ? "border-brand bg-brand/10 text-brand"
                          : "border-navy/10 bg-surface text-navy hover:border-brand/30",
                      )}
                    >
                      {naira(preset)}
                    </button>
                  );
                })}
              </div>

              <div className="mt-2.5 flex h-11 items-center gap-2 rounded-xl border border-navy/15 bg-canvas px-3 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15">
                <span className="font-amount text-sm font-bold text-navy/65">₦</span>
                <input
                  id="amount"
                  type="number"
                  inputMode="numeric"
                  value={amount}
                  aria-invalid={Boolean(errors.amount)}
                  aria-describedby={errors.amount ? "amount-error" : undefined}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    clearError("amount");
                    idempotencyKey.renew();
                  }}
                  placeholder="Or enter custom amount (min ₦50)"
                  className="w-full min-w-0 bg-transparent font-amount text-sm font-bold text-navy outline-none placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:text-navy/60"
                />
              </div>
              <FieldError id="amount-error" message={errors.amount} className="mt-1 text-xs" />
            </div>
          ) : (
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-navy">Choose Data Plan</span>
                <span className="text-[11px] font-semibold text-navy/65">
                  {planPage === 0 ? "Recent & Popular" : `Sorted by price (Page ${planPage + 1})`}
                </span>
              </div>

              <div id="plan" className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
                {currentPlans.map((item) => {
                  const active = plan === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setPlan(item.id);
                        clearError("plan");
                        idempotencyKey.renew();
                      }}
                      className={cn(
                        "flex flex-col justify-between rounded-2xl border p-3 text-left transition-all",
                        active
                          ? "border-brand bg-brand/8 shadow-[0_2px_10px_rgba(47,47,228,0.1)]"
                          : "border-navy/10 bg-surface hover:border-brand/30",
                      )}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-amount text-base font-bold text-navy">{item.size}</span>
                        {item.recent && (
                          <span className="rounded-full bg-brand/12 px-2 py-0.5 text-[11px] font-semibold leading-none text-brand">
                            Recent
                          </span>
                        )}
                      </div>
                      <span className="mt-1 text-xs text-navy/70">Valid for {item.validity}</span>
                      <span className="mt-2 font-amount text-sm font-bold tabular-nums text-brand">
                        {formatNaira(item.priceNgn, { decimals: 0 })}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Numbered carousel pills: active is 26px, inactive is smaller (22px) */}
              {planPages.length > 1 && (
                <div className="mt-3 flex items-center justify-center gap-2" role="tablist" aria-label="Data plan pages">
                  {planPages.map((_, idx) => {
                    const active = idx === planPage;
                    return (
                      <button
                        key={idx}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        aria-label={`Data plans page ${idx + 1}`}
                        onClick={() => setPlanPage(idx)}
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
              <FieldError id="plan-error" message={errors.plan} className="mt-1 text-xs" />
            </div>
          )}

          <button
            type="submit"
            className="mt-1 flex h-12 w-full items-center justify-center rounded-2xl bg-brand text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover"
          >
            {tab === "airtime" ? "Buy Airtime" : "Buy Data"}
            {displayPrice ? ` (${displayPrice})` : ""}
          </button>
        </form>
      </section>

      {/* Review & PIN Bottom Sheet (Centered modal on sm+, bottom sheet on mobile) */}
      {sheetStep !== "closed" && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-navy/45 backdrop-blur-[2px] sm:items-center sm:p-4"
          onClick={() => setSheetStep("closed")}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={sheetStep === "review" ? "Confirm top-up details" : "Enter transaction PIN"}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-t-[24px] border border-navy/10 bg-canvas px-5 pb-6 pt-3 shadow-[0_-12px_36px_rgba(6,6,74,0.2)] sm:rounded-[24px]"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-navy/15 sm:hidden" aria-hidden />

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {sheetStep === "pin" && (
                  <button
                    type="button"
                    onClick={() => setSheetStep("review")}
                    aria-label="Back to details"
                    className="grid size-8 place-items-center rounded-full bg-surface text-navy hover:bg-brand/10"
                  >
                    <ArrowLeft className="size-4" aria-hidden />
                  </button>
                )}
                <h2 className="text-base font-bold text-navy">
                  {sheetStep === "review" ? "Confirm Purchase" : "Enter Transaction PIN"}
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

            {sheetStep === "review" ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-2xl border border-navy/10 bg-surface p-4 text-center">
                  <p className="text-xs font-medium text-navy/65">Amount to Pay</p>
                  <p className="mt-1 font-amount text-2xl font-bold tabular-nums text-navy">
                    {displayPrice}
                  </p>
                </div>

                <dl className="divide-y divide-navy/10 rounded-2xl border border-navy/10 bg-canvas px-4 text-xs">
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-navy/65">Service</dt>
                    <dd className="font-semibold text-navy">{tab === "airtime" ? "Airtime Top-up" : "Data Bundle"}</dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-navy/65">Network</dt>
                    <dd className="flex items-center gap-2 font-semibold text-navy">
                      <NetworkLogo network={selectedNetwork} className="size-5 rounded-full" />
                      {selectedNetwork.name}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-navy/65">Phone Number</dt>
                    <dd className="font-amount font-bold tabular-nums text-navy">{phone}</dd>
                  </div>
                  {tab === "data" && selectedPlanObj && (
                    <div className="flex items-center justify-between py-3">
                      <dt className="text-navy/65">Data Plan</dt>
                      <dd className="font-semibold text-navy">
                        {selectedPlanObj.size} ({selectedPlanObj.validity})
                      </dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-navy/65">Payment Method</dt>
                    <dd className="font-semibold text-navy">NGN Wallet</dd>
                  </div>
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
            ) : (
              <div className="mt-4 space-y-4">
                <p className="text-xs text-navy/70">
                  Enter your 4-digit PIN to pay{" "}
                  <strong className="font-amount text-navy">{displayPrice}</strong> for{" "}
                  <strong className="text-navy">{selectedNetwork.name}</strong>.
                </p>

                {/* Mobile visual PIN slots (driven by custom numpad below) */}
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

                {/* Desktop / tablet keyboard PIN inputs */}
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

                {pinError && <p className="text-center text-xs font-medium text-danger-strong">{pinError}</p>}

                {/* Custom Mobile Numpad */}
                <div className="grid grid-cols-3 gap-2 sm:hidden" role="group" aria-label="PIN keypad">
                  {["1", "2", "3", "4", "5", "6", "7", "8", "9", "clear", "0", "back"].map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => pressNumpad(key)}
                      aria-label={key === "back" ? "Backspace" : key === "clear" ? "Clear PIN" : `Digit ${key}`}
                      className={cn(
                        "grid h-12 place-items-center rounded-xl font-amount text-base font-bold transition-colors active:scale-95",
                        key === "clear" || key === "back"
                          ? "bg-canvas text-xs font-semibold text-navy/75 hover:bg-surface"
                          : "border border-navy/10 bg-surface text-navy hover:bg-brand/10",
                      )}
                    >
                      {key === "back" ? <Delete className="size-5" aria-hidden /> : key === "clear" ? "Clear" : key}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={isPaying}
                  onClick={handleConfirmPay}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-sm font-bold text-white shadow-[0_8px_20px_rgba(47,47,228,0.24)] transition-colors hover:bg-brand-hover disabled:opacity-60"
                >
                  <LockKeyhole className="size-4" aria-hidden />
                  {isPaying ? "Processing..." : `Confirm & Pay ${displayPrice}`}
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
