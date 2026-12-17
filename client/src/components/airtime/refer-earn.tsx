import Link from "next/link";
import { ArrowRight, Gift } from "lucide-react";
import { cn } from "@/lib/utils";
import { primaryButton } from "./styles";

/** Figma 77:3245. */
export function ReferEarn() {
  return (
    <section
      aria-labelledby="refer-earn"
      className="flex min-h-[154px] gap-[10px] rounded-card border border-navy/5 bg-surface px-[22px] pb-5 pt-[27px] shadow-[10px_10px_5px_0_rgba(0,0,0,0.02)]"
    >
      <Gift className="size-[49px] shrink-0 text-brand" strokeWidth={1.25} aria-hidden />
      <div className="min-w-0">
        <h2 id="refer-earn" className="text-sm font-semibold leading-[14px] text-navy">Refer &amp; Earn</h2>
        <p className="mt-3 text-xs text-navy">
          Earn 0.5% of the margin as bonus credit when a friend you refer transacts
        </p>
        <Link href="/referrals" className={cn(primaryButton, "mt-4 w-40")}>
          Share Your Link <ArrowRight className="size-4" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
