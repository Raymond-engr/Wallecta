import Link from "next/link";
import { ArrowRight, Bitcoin, ChartNoAxesColumn, CreditCard, History, Wifi } from "lucide-react";
import { card } from "@/components/wallet/sections";

const actions = [
  { title: "Gift Cards", text: "Trade Gift Cards", href: "/gift-cards", icon: CreditCard },
  { title: "Crypto", text: "Buy & Sell Crypto", href: "/crypto", icon: Bitcoin },
  { title: "Internet", text: "Buy Data Plans", href: "/airtime", icon: Wifi },
  { title: "Airtime", text: "Top up airtime", href: "/airtime", icon: ChartNoAxesColumn },
  { title: "Transactions", text: "View history", href: "/transactions", icon: History },
];

/** Figma 18:343 (636x200). Tiles are 112x136. */
export function QuickActions() {
  return (
    <section aria-labelledby="quick-actions" className={`${card} px-[21px] pb-5 pt-4`}>
      <div className="flex h-[18px] items-center justify-between text-xs font-semibold">
        <h2 id="quick-actions" className="text-navy">Quick Actions</h2>
        <Link href="/services" className="flex items-center gap-1.5 text-brand">
          View all services <ArrowRight className="size-3" aria-hidden />
        </Link>
      </div>
      <ul className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
        {actions.map(({ title, text, href, icon: Icon }) => (
          <li key={title}>
            <Link href={href} className="flex h-34 flex-col items-center rounded-card border border-lavender/50 bg-surface px-2 pt-[11px] text-center transition-colors hover:border-brand/40">
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-lavender/24 text-brand">
                <Icon className="size-6" strokeWidth={1.5} aria-hidden />
              </span>
              <span className="mt-2 text-xs font-semibold leading-[18px] text-navy">{title}</span>
              <span className="text-[10px] leading-4 text-black">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
