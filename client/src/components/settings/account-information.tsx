import { Check, ChevronDown, SquarePen } from "lucide-react";
import { cn } from "@/lib/utils";
import { panel } from "./styles";

// Sample values from the design; replace with the signed-in user.
const rows = [
  { label: "FULL NAME", value: "VIVIAN VEREM" },
  { label: "EMAIL ADDRESS", value: "vivianverem@gmail.com" },
  { label: "PHONE NUMBER", value: "+2349056239846" },
];

/** Figma 40:1056 (680x320). */
export function AccountInformation() {
  return (
    <section aria-labelledby="account-information" className={cn(panel, "min-h-[320px] px-4 pb-6 pt-[26.5px] sm:px-[21.5px] sm:pb-[37.5px]")}>
      <div className="flex h-[38px] items-center justify-between gap-2 sm:pr-5">
        <h2 id="account-information" className="text-lg font-semibold leading-[18px] text-navy">Account Information</h2>
        {/* TODO: edit flow. The chevron is in the design; nothing opens from it yet. */}
        <button type="button" className="flex h-[38px] w-[90px] shrink-0 items-center justify-between rounded-lg border-[0.5px] border-brand/20 pl-2 pr-2.5 text-xs font-semibold leading-[18px] text-brand transition-colors hover:bg-brand/5">
          <SquarePen className="size-5" strokeWidth={1.5} aria-hidden />
          Edit
          <ChevronDown className="size-3" aria-hidden />
        </button>
      </div>

      <dl className="mt-[26px] rounded-xl border-[0.5px] border-brand/20 sm:max-w-[632px]">
        {rows.map(({ label, value }) => (
          <div key={label} className="grid min-h-12 grid-cols-[109px_minmax(0,1fr)] items-center border-t-[0.5px] border-brand/20 pl-[19.5px] first:border-t-0">
            <dt className="text-[10px] leading-[normal] text-navy">{label}</dt>
            <dd className="break-words pr-3 text-xs font-semibold leading-[18px] text-navy">{value}</dd>
          </div>
        ))}
        <div className="grid min-h-12 grid-cols-[109px_minmax(0,1fr)] items-center border-t-[0.5px] border-brand/20 pl-[19.5px]">
          <dt className="text-[10px] leading-[normal] text-navy">ACCOUNT TYPE</dt>
          <dd>
            <span className="inline-flex h-7 w-[148px] items-center gap-[9px] rounded-3xl bg-success/20 pl-1 text-xs font-semibold leading-[18px] text-success">
              <span aria-hidden className="grid size-[19px] place-items-center rounded-full bg-success text-white">
                <Check className="size-4" strokeWidth={1.5} />
              </span>
              Verified account
            </span>
          </dd>
        </div>
      </dl>
    </section>
  );
}
