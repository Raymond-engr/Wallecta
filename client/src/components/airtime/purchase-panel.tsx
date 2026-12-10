"use client";

import { useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { ArrowRight, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { FieldError } from "@/components/ui/field-error";
import { purchaseSchema } from "@/lib/validations/airtime";
import { cn } from "@/lib/utils";
import { airtimePresets, dataPlans, networkById, networks, type NetworkId } from "./data";
import { NetworkLogo } from "./network-logo";
import { field, outlined, primaryButton } from "./styles";

type Tab = "airtime" | "data";
type FieldName = "network" | "phone" | "amount" | "plan";
type FieldErrors = Partial<Record<FieldName, string>>;

const FIELD_ORDER: FieldName[] = ["network", "phone", "amount", "plan"];
const tabs: { id: Tab; label: string }[] = [
  { id: "airtime", label: "Airtime" },
  { id: "data", label: "Data" },
];

const label = "text-[10px] leading-[normal] text-navy";
const errorText = "mt-0 text-[10px]";
const naira = (value: number) => `₦${value.toLocaleString("en-US")}`;

type Props = { initialTab: Tab; initialNetwork: NetworkId; initialPlan: string };

/** Figma 77:3374 (tabs 77:3408, 77:3410) and the form card 77:3375. */
export function PurchasePanel({ initialTab, initialNetwork, initialPlan }: Props) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [network, setNetwork] = useState<NetworkId>(initialNetwork);
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [custom, setCustom] = useState(false);
  const [plan, setPlan] = useState(initialPlan);
  const [errors, setErrors] = useState<FieldErrors>({});
  const amountInput = useRef<HTMLInputElement>(null);

  const selected = networkById[network];
  const plans = dataPlans.filter((p) => p.network === network);

  function clearError(name: FieldName) {
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  }

  function changeTab(next: Tab) {
    setTab(next);
    setErrors({});
  }

  function pickPreset(value: number) {
    setAmount(String(value));
    setCustom(false);
    clearError("amount");
  }

  function startCustomAmount() {
    setCustom(true);
    amountInput.current?.focus();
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
    // TODO: open the confirmation step and call services/airtime.ts. Neither is designed or built yet.
    toast.info("Details look good. The payment step is not built yet.");
  }

  return (
    <section id="purchase" aria-label="Buy airtime or data" className={cn(outlined, "bg-white px-[19px] pb-[19px] pt-5")}>
      <div role="group" aria-label="Purchase type" className="flex w-fit overflow-hidden rounded-lg border-[0.5px] border-brand/20 bg-white shadow-[10px_10px_4px_0_rgba(0,0,0,0.02)]">
        {tabs.map(({ id, label: text }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => changeTab(id)}
            className={cn("h-12 w-[120px] text-xs font-semibold text-brand transition-colors", tab === id ? "bg-brand/10" : "hover:bg-brand/5")}
          >
            {text}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} noValidate aria-labelledby="purchase-title" className={cn("@container mt-[18px] rounded-xl border-[0.5px] border-brand/20 bg-white px-2.5 pb-3 pt-2")}>
        <h2 id="purchase-title" className="text-sm font-semibold leading-[14px] text-navy">
          {tab === "airtime" ? "Buy Airtime" : "Buy Data"}
        </h2>

        <div className="mt-2 grid grid-cols-1 gap-x-2 gap-y-2.5 @min-[480px]:grid-cols-[minmax(0,180fr)_minmax(0,220fr)_minmax(0,180fr)]">
          <div className="flex flex-col gap-2">
            <label htmlFor="network" className={label}>Select Network</label>
            <div className={cn(field, "relative")}>
              <NetworkLogo network={selected} className="pointer-events-none absolute left-2.5 h-[18px] w-6 rounded-sm" />
              <select
                id="network"
                value={network}
                aria-invalid={Boolean(errors.network)}
                aria-describedby={errors.network ? "network-error" : undefined}
                onChange={(e) => {
                  setNetwork(e.target.value as NetworkId);
                  setPlan("");
                  clearError("network");
                }}
                className="h-full w-full min-w-0 appearance-none bg-transparent pl-[41px] pr-7 outline-none"
              >
                {networks.map((n) => (
                  <option key={n.id} value={n.id}>{n.name}</option>
                ))}
              </select>
              {/* The chevron is not in Figma: a native select needs some sign that it opens. */}
              <ChevronDown className="pointer-events-none absolute right-2.5 size-3 text-navy/50" aria-hidden />
            </div>
            <FieldError id="network-error" message={errors.network} className={errorText} />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor="phone" className={label}>Phone Number</label>
            <div className={cn(field, "pl-1.5")}>
              <Image src="/images/airtime/flags/ng.png" alt="" width={18} height={18} className="size-[18px] shrink-0 rounded-full object-cover" />
              <span className="ml-[15px] shrink-0">+234</span>
              <span className="ml-1.5 h-full w-px shrink-0 bg-brand/20" aria-hidden />
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={11}
                placeholder="8061840284"
                value={phone}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "phone-error" : undefined}
                onChange={(e) => {
                  setPhone(e.target.value.replace(/\D/g, ""));
                  clearError("phone");
                }}
                className="h-full min-w-0 flex-1 bg-transparent px-[13px] outline-none placeholder:text-navy/20"
              />
            </div>
            <FieldError id="phone-error" message={errors.phone} className={errorText} />
          </div>

          {tab === "airtime" ? (
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="amount" className={label}>Amount</label>
                <button type="button" onClick={startCustomAmount} className="text-[8px] leading-[normal] text-brand hover:underline">
                  Custom Amount
                </button>
              </div>
              <div className={field}>
                <input
                  ref={amountInput}
                  id="amount"
                  inputMode="numeric"
                  readOnly={!custom}
                  placeholder="Select Amount"
                  value={custom || !amount ? amount : naira(Number(amount))}
                  aria-invalid={Boolean(errors.amount)}
                  aria-describedby={errors.amount ? "amount-error" : undefined}
                  onChange={(e) => {
                    setAmount(e.target.value.replace(/\D/g, ""));
                    clearError("amount");
                  }}
                  className="h-full min-w-0 flex-1 bg-transparent px-2 outline-none placeholder:text-navy"
                />
              </div>
              <FieldError id="amount-error" message={errors.amount} className={errorText} />
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {/* Not in Figma: the Data tab is not drawn. Same box as the amount field, with the plans for the chosen network. */}
              <label htmlFor="plan" className={label}>Data Plan</label>
              <div className={cn(field, "relative")}>
                <select
                  id="plan"
                  value={plan}
                  aria-invalid={Boolean(errors.plan)}
                  aria-describedby={errors.plan ? "plan-error" : undefined}
                  onChange={(e) => {
                    setPlan(e.target.value);
                    clearError("plan");
                  }}
                  className="h-full w-full min-w-0 appearance-none bg-transparent pl-2 pr-7 outline-none"
                >
                  <option value="">Select Data Plan</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>{`${p.size} - ${p.validity} (${p.price})`}</option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 size-3 text-navy/50" aria-hidden />
              </div>
              <FieldError id="plan-error" message={errors.plan} className={errorText} />
            </div>
          )}
        </div>

        <div className="mt-2 flex flex-wrap gap-2">
          {tab === "airtime" &&
            airtimePresets.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={!custom && amount === String(value)}
                onClick={() => pickPreset(value)}
                className="h-9 w-20 rounded-md border-[0.5px] border-brand/20 bg-brand/5 font-amount text-[10px] font-bold text-navy transition-colors hover:bg-brand/10 aria-pressed:border-brand aria-pressed:bg-brand/15"
              >
                {naira(value)}
              </button>
            ))}
          <button type="submit" className={cn(primaryButton, "min-w-[156px] flex-1 rounded-md", tab === "data" && "flex-none")}>
            Continue <ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      </form>
    </section>
  );
}
