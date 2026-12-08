import { Check } from "lucide-react";

// Sample values from the design; replace with the signed-in user.
// Label casing is as designed (the first three are upper case, the last two are not): confirm with the designer.
const details = [
  ["FULL NAME", "VIVIAN VEREM"],
  ["EMAIL ADDRESS", "vivianverem@gmail.com"],
  ["PHONE NUMBER", "+2349056239846"],
  ["Date of Birth", "12 Jan 1995"],
  ["Country", "Nigeria"],
];

const checks = ["Identity Verified", "Phone Verified", "Email Verified", "Address Verified"];

/** Figma 37:783 (1109x320): details table on the left, verification list on the right. */
export function PersonalInfo() {
  return (
    <div className="grid flex-1 gap-8 p-6 sm:p-8 xl:grid-cols-[minmax(0,632px)_290px] xl:items-center xl:justify-between xl:py-0 xl:pl-[31.5px] xl:pr-[60.5px]">
      {/* The row divider lines in Figma have 0% opacity, so none are drawn. */}
      <dl className="xl:pl-[19.5px]">
        {details.map(([label, value]) => (
          <div key={label} className="grid min-h-12 grid-cols-[110px_minmax(0,1fr)] items-center gap-x-4 xl:grid-cols-[221px_minmax(0,1fr)] xl:gap-x-0">
            <dt className="text-[10px] leading-[normal] text-navy">{label}</dt>
            <dd className="break-words text-xs font-semibold leading-[18px] text-navy">{value}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="verification-details" className="rounded-xl bg-brand/[0.02] px-[23px] pb-3 pt-[22px] xl:h-[217px]">
        <h2 id="verification-details" className="text-base font-semibold leading-4 text-navy">Verification Details</h2>
        <ul className="mt-[23px] flex flex-col gap-4">
          {checks.map((label) => (
            <li key={label} className="flex items-center gap-5 text-sm leading-[normal] text-navy">
              <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-success text-white">
                <Check className="size-5" strokeWidth={1.9} />
              </span>
              {label}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
