import { cn } from "@/lib/utils";
import { panel } from "./styles";

// Figma says "Your both get rewarded" in the last step.
const steps = [
  "Share your referral link",
  "Your friend signs up",
  "They make a transaction",
  "You both get rewarded",
];

/** Figma 76:1859 (443x292). The connector is a 1px line drawn in the 20px gap under every step but the last. */
export function ReferralSteps() {
  return (
    <section aria-labelledby="referral-steps" className={cn(panel, "min-h-[292px] px-[35px] pb-10 pt-[39px]")}>
      <h2 id="referral-steps" className="text-sm font-semibold leading-[14px] text-navy">
        How it works
      </h2>
      <ol className="mt-[31px] flex flex-col gap-5">
        {steps.map((step, index) => (
          <li
            key={step}
            className={cn(
              "relative flex h-6 items-center gap-[15px] text-[10px] leading-[normal] text-brand",
              index < steps.length - 1 && "after:absolute after:left-[11.5px] after:top-6 after:h-5 after:w-px after:bg-brand/20",
            )}
          >
            <span
              aria-hidden
              className="grid size-6 shrink-0 place-items-center rounded-full bg-brand text-xs font-semibold leading-[18px] text-white"
            >
              {index + 1}
            </span>
            {step}
          </li>
        ))}
      </ol>
    </section>
  );
}
