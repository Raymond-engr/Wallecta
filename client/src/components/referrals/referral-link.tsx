import { Link2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { CopyLinkButton } from "./copy-link-button";
import { iconBadge, panel } from "./styles";

// Sample value from the design; replace with the signed-in user's referral code.
// Figma says "https//wallecta.com//ref/VIVIANVEREM" (no colon, double slash).
const referralLink = "https://wallecta.com/ref/VIVIANVEREM";

/** Figma 76:1843 (650x218). Icon beside the text from `sm`; the link field and Copy button wrap on narrow cards. */
export function ReferralLink() {
  return (
    <section
      aria-labelledby="referral-link"
      className={cn(
        panel,
        "flex min-h-[218px] flex-col gap-5 p-6 sm:flex-row sm:items-start sm:gap-3.5 sm:pb-[34px] sm:pl-[33px] sm:pr-[33px] sm:pt-[31px]",
      )}
    >
      <span aria-hidden className={cn(iconBadge, "size-[102px] bg-brand/10")}>
        <Link2 className="size-12 text-brand" strokeWidth={1.25} />
      </span>
      <div className="min-w-0 flex-1 sm:pt-0.5">
        {/* Figma says "Your  Referral Link" (double space) and "Share you unique link". */}
        <h2 id="referral-link" className="text-[22px] font-semibold leading-[22px] text-navy">
          Your Referral Link
        </h2>
        <p className="mt-3 max-w-[460px] text-base leading-[normal] text-navy/80">
          Share your unique link with friends and earn rewards when they sign up and complete their first transaction.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Input
            readOnly
            aria-label="Your referral link"
            value={referralLink}
            className="w-auto min-w-0 flex-1 basis-[200px] text-ellipsis border-[0.5px] border-brand/10 bg-brand/5 px-[17px] text-sm font-semibold leading-[14px] text-navy/40"
          />
          <CopyLinkButton value={referralLink} />
        </div>
      </div>
    </section>
  );
}
