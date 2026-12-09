import Image from "next/image";
import { ArrowRight, BookOpen, Check, MessageCircleMore, ShieldCheck, Star, Zap } from "lucide-react";
import { card } from "@/lib/styles";

const reasons = [
  { title: "Best Rates", text: "Get competitive rates for all major brands", icon: Star },
  { title: "Fast Processing", text: "Most trades are completed within minutes", icon: Zap },
  { title: "Secure & Reliable", text: "Your transactions are protected with advanced security.", icon: ShieldCheck },
  { title: "24/7 Support", text: "We’re always here to help.", icon: MessageCircleMore },
];

export function Aside() {
  return (
    <aside className="grid min-w-0 grid-cols-1 gap-2 xl:pt-3">
      <section className={`${card} bg-surface p-5 text-[10px]`}>
        <h2 className="flex items-center gap-3 text-xs font-semibold">
          <span className="grid size-7 place-items-center rounded-full bg-lavender/25 text-brand"><BookOpen className="size-5" aria-hidden /></span>
          Quick Guide
        </h2>
        <h3 className="mt-2 text-xs font-semibold">How to sell guide</h3>
        <p className="mt-2 max-w-[200px]">Follow our simple steps to sell your gift cards and get paid instantly.</p>
        <button type="button" className="mt-4 flex items-center gap-1 font-semibold text-brand">Learn more <ArrowRight className="size-3" aria-hidden /></button>
      </section>
      <section className={`${card} px-[23px] py-5`}>
        <h2 className="text-xs font-semibold text-navy">Why Trade With Wallecta</h2>
        <ul className="mt-6 space-y-[29px]">
          {reasons.map(({ title, text, icon: Icon }) => (
            <li key={title} className="flex items-center gap-[13px] text-[10px]">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-lavender/25 text-brand"><Icon className="size-6" strokeWidth={1.5} aria-hidden /></span>
              <div>
                <h3 className="text-xs font-semibold leading-[18px]">{title}</h3>
                <p className="max-w-[215px]">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-1.5 flex min-h-[230px] gap-0.5 rounded-card bg-brand py-7 pr-4 text-[10px] text-white">
        <Image src="/images/gift-cards/security.png" alt="" width={63} height={52} className="h-[52px] object-cover" />
        <div>
          <h2 className="text-xs font-semibold leading-[18px]">Your Security Matters</h2>
          <p className="mt-3 max-w-[200px]">Complete your KYC verification to unlock higher limits and better rates.</p>
          <button type="button" className="mt-3 flex h-9 w-[120px] items-center justify-center gap-2 rounded-lg bg-white text-xs font-semibold text-brand">
            Verify Now <ArrowRight className="size-4" aria-hidden />
          </button>
          <ul className="mt-3">
            {["Identity verification", "Secure transactions", "Full platform access"].map((t) => (
              <li key={t} className="flex items-center gap-1.5 leading-[18px]">
                <span className="grid size-3 place-items-center rounded-full bg-white text-brand"><Check className="size-2" aria-hidden /></span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </aside>
  );
}
