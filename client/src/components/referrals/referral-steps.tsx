import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";
import { REFERRAL_SIGNUP_BONUS_NGN } from "./constants";
import { panel } from "./styles";

const signupBonus = formatNaira(REFERRAL_SIGNUP_BONUS_NGN, { decimals: 0 });

const steps = [
  "Share your referral link",
  `Your friend signs up and gets a ${signupBonus} welcome bonus`,
  "They complete a bill, eSIM, gift card or flight",
  "You earn 0.5% of the margin as bonus credit",
];

/** Figma 76:1859 (443x292). The connector is a 1px line drawn in the 20px gap under every step but the last. */
export function ReferralSteps() {
  return (
    <section aria-labelledby="referral-steps" className={cn(panel, "min-h-[292px] px-5 pb-10 pt-[39px] sm:px-[35px]")}>
      <h2 id="referral-steps" className="text-sm font-semibold leading-[14px] text-navy">
        How it works
      </h2>
      <ol className="mt-[31px] flex flex-col gap-5">
        {steps.map((step, index) => (
          <li
            key={step}
            className={cn(
              "relative flex items-start gap-[15px] text-xs leading-[18px] text-brand",
              index < steps.length - 1 &&
                "after:absolute after:left-[11.5px] after:top-6 after:-bottom-5 after:w-px after:bg-brand/20",
            )}
          >
            <span
              aria-hidden
              className="grid size-6 shrink-0 place-items-center rounded-full bg-brand text-xs font-semibold leading-[18px] text-white"
            >
              {index + 1}
            </span>
            <span className="min-w-0 pt-[3px]">{step}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
