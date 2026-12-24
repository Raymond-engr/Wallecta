"use client";

import { useState } from "react";
import {
  AtSign,
  Bookmark,
  Building2,
  ChevronDown,
  Phone,
  Plus,
  Trash2,
  Tv,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { normaliseApiError } from "@/lib/api-error";
import { control } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { createBeneficiarySchema } from "@/lib/validations/settings";
import {
  useAddBeneficiaryMutation,
  useDeleteBeneficiaryMutation,
  useGetBeneficiariesQuery,
} from "@/store/api/authApi";
import type { BeneficiaryType } from "@/types/api/auth";
import { panel } from "./styles";

const typeOptions: { value: BeneficiaryType; label: string; placeholder: string; providerHint: string }[] = [
  { value: "PHONE", label: "Phone Number", placeholder: "08012345678", providerHint: "MTN, Airtel, Glo" },
  { value: "BANK", label: "Bank Account", placeholder: "0123456789", providerHint: "GTBank, Access, Zenith" },
  { value: "METER", label: "Electricity Meter", placeholder: "45120987654", providerHint: "IKEDC, EKEDC, AEDC" },
  { value: "SMARTCARD", label: "Cable Smartcard", placeholder: "7029384756", providerHint: "DStv, GOtv, Startimes" },
  { value: "P2P", label: "Wallecta @tag", placeholder: "@adaeze", providerHint: "Wallecta" },
];

const typeIcons: Record<BeneficiaryType, typeof Phone> = {
  PHONE: Phone,
  BANK: Building2,
  METER: Zap,
  SMARTCARD: Tv,
  P2P: AtSign,
};

export function BeneficiariesPanel() {
  const { data, isLoading, isError, refetch } = useGetBeneficiariesQuery();
  const [addBeneficiary, { isLoading: isAdding }] = useAddBeneficiaryMutation();
  const [deleteBeneficiary, { isLoading: isDeleting }] = useDeleteBeneficiaryMutation();

  const [filter, setFilter] = useState<"ALL" | BeneficiaryType>("ALL");
  const [showForm, setShowForm] = useState(false);

  const [type, setType] = useState<BeneficiaryType>("PHONE");
  const [label, setLabel] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [provider, setProvider] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const beneficiaries = data?.data ?? [];
  const filtered = filter === "ALL" ? beneficiaries : beneficiaries.filter((b) => b.type === filter);
  const activeOption = typeOptions.find((o) => o.value === type) ?? typeOptions[0];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});

    const parsed = createBeneficiarySchema.safeParse({
      type,
      label,
      identifier,
      provider: provider.trim() || undefined,
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) errs[key] = issue.message;
      });
      setFieldErrors(errs);
      return;
    }

    try {
      const res = await addBeneficiary(parsed.data).unwrap();
      toast.success(res.message || "Beneficiary saved");
      setLabel("");
      setIdentifier("");
      setProvider("");
      setShowForm(false);
    } catch (err) {
      toast.error(normaliseApiError(err).message);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      await deleteBeneficiary(id).unwrap();
      toast.success(`${name} removed from beneficiaries`);
    } catch (err) {
      toast.error(normaliseApiError(err).message);
    }
  };

  return (
    <section
      aria-labelledby="beneficiaries-heading"
      className={cn(panel, "px-4 py-6 sm:px-6")}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
            <Bookmark className="size-4" strokeWidth={1.8} aria-hidden />
          </span>
          <div>
            <h2 id="beneficiaries-heading" className="text-base font-bold text-navy sm:text-lg">
              Saved Beneficiaries
            </h2>
            <p className="text-xs text-navy/70">
              Quick-pick phones, meters, smartcards, bank accounts, and @tags across Wallecta.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-control bg-brand px-3.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
        >
          {showForm ? <X className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
          <span>{showForm ? "Cancel" : "Add Beneficiary"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleAdd}
          className="mt-5 grid grid-cols-1 gap-4 rounded-2xl border border-brand/15 bg-surface p-4 sm:grid-cols-2"
        >
          <div>
            <label htmlFor="ben-type" className="mb-1.5 block text-xs font-semibold text-navy">
              Category
            </label>
            <div className="relative">
              <select
                id="ben-type"
                value={type}
                onChange={(e) => setType(e.target.value as BeneficiaryType)}
                className={cn(control, "w-full appearance-none pl-3.5 pr-9")}
              >
                {typeOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-navy/60"
                aria-hidden
              />
            </div>
          </div>

          <div>
            <label htmlFor="ben-label" className="mb-1.5 block text-xs font-semibold text-navy">
              Nickname
            </label>
            <input
              id="ben-label"
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="e.g. Home Prepaid Meter"
              className={cn(control, "w-full px-3.5 placeholder:text-navy/65")}
            />
            {fieldErrors.label && (
              <p className="mt-1 text-xs font-medium text-danger-strong">{fieldErrors.label}</p>
            )}
          </div>

          <div>
            <label htmlFor="ben-identifier" className="mb-1.5 block text-xs font-semibold text-navy">
              {activeOption.label}
            </label>
            <input
              id="ben-identifier"
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={activeOption.placeholder}
              className={cn(control, "font-amount tabular-nums w-full px-3.5 placeholder:text-navy/65")}
            />
            {fieldErrors.identifier && (
              <p className="mt-1 text-xs font-medium text-danger-strong">{fieldErrors.identifier}</p>
            )}
          </div>

          <div>
            <label htmlFor="ben-provider" className="mb-1.5 block text-xs font-semibold text-navy">
              Provider / Bank (Optional)
            </label>
            <input
              id="ben-provider"
              type="text"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              placeholder={activeOption.providerHint}
              className={cn(control, "w-full px-3.5 placeholder:text-navy/65")}
            />
          </div>

          <div className="flex justify-end sm:col-span-2">
            <button
              type="submit"
              disabled={isAdding}
              className="h-11 w-full rounded-control bg-brand px-5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60 sm:w-auto"
            >
              {isAdding ? "Saving..." : "Save Beneficiary"}
            </button>
          </div>
        </form>
      )}

      {/* Filter pills */}
      <div className="mt-5 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          aria-pressed={filter === "ALL"}
          onClick={() => setFilter("ALL")}
          className={cn(
            "h-8 shrink-0 rounded-full border px-3 text-xs font-semibold transition-colors",
            filter === "ALL"
              ? "border-brand bg-brand text-white"
              : "border-navy/10 bg-surface text-navy hover:border-brand/30",
          )}
        >
          All ({beneficiaries.length})
        </button>
        {typeOptions.map((opt) => (
          <button
            key={opt.value}
            type="button"
            aria-pressed={filter === opt.value}
            onClick={() => setFilter(opt.value)}
            className={cn(
              "h-8 shrink-0 whitespace-nowrap rounded-full border px-3 text-xs font-semibold transition-colors",
              filter === opt.value
                ? "border-brand bg-brand text-white"
                : "border-navy/10 bg-surface text-navy hover:border-brand/30",
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Beneficiaries list */}
      <div className="mt-4">
        {isLoading ? (
          <div className="grid grid-cols-1 gap-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 animate-pulse rounded-xl bg-surface" />
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-xl border border-danger/20 bg-danger/5 p-4 text-xs text-danger-strong">
            <p className="font-semibold">Unable to load saved beneficiaries.</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-navy/15 bg-surface/50 px-4 py-8 text-center">
            <p className="text-xs font-semibold text-navy">No saved beneficiaries in this category</p>
            <p className="mt-1 text-xs text-navy/65">
              Save frequent phone numbers, bank accounts, meters, or @tags for faster checkout.
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-2.5">
            {filtered.map((item) => {
              const Icon = typeIcons[item.type] ?? Bookmark;
              return (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border-[0.5px] border-brand/20 bg-canvas px-3.5 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
                      <Icon className="size-4" strokeWidth={1.75} aria-hidden />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-navy">{item.label}</p>
                      <p className="truncate text-xs text-navy/70">
                        <span className="font-amount tabular-nums font-semibold text-ink-strong">
                          {item.identifier}
                        </span>
                        {item.provider ? ` · ${item.provider}` : ""}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={() => handleDelete(item.id, item.label)}
                    aria-label={`Remove ${item.label}`}
                    className="grid size-9 shrink-0 place-items-center rounded-control border border-navy/10 text-navy/70 transition-colors hover:border-danger/30 hover:bg-danger/5 hover:text-danger-strong disabled:opacity-50"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
