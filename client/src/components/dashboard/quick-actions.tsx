import Link from "next/link";
import {
  Bitcoin, ChevronRight, Gift, Globe, Plane, Smartphone, Users, Wallet, Wifi,
} from "lucide-react";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";

const services = [
  { title: "Airtime", href: "/airtime", icon: Smartphone, featured: true },
  { title: "Data", href: "/airtime", icon: Wifi, featured: true },
  { title: "Gift Cards", href: "/gift-cards", icon: Gift, badge: "HOT" },
  { title: "Crypto", href: "/crypto", icon: Bitcoin },
  { title: "eSIM", href: "/esim", icon: Globe },
  { title: "Flights", href: "/flights", icon: Plane },
  { title: "Refer & Earn", href: "/referrals", icon: Users },
  { title: "Wallet", href: "/wallet", icon: Wallet },
];

/** PalmPay/OPay-style 4-column service grid with Airtime and Data prioritized first. */
export function QuickActions() {
  return (
    <section aria-labelledby="quick-actions" className={cn(card, "px-3.5 py-4 sm:px-5")}>
      <div className="flex items-center justify-between">
        <h2 id="quick-actions" className="text-sm font-bold text-navy">
          Services
        </h2>
        <Link href="/airtime" className="inline-flex items-center gap-0.5 text-xs font-semibold text-brand hover:underline">
          More <ChevronRight className="size-3.5" aria-hidden />
        </Link>
      </div>

      <ul className="mt-3.5 grid grid-cols-4 gap-x-2 gap-y-4">
        {services.map(({ title, href, icon: Icon, featured, badge }) => (
          <li key={title}>
            <Link href={href} className="group flex flex-col items-center gap-1.5 py-1 text-center">
              <span
                className={cn(
                  "relative grid size-12 place-items-center rounded-2xl text-brand transition-transform group-active:scale-95",
                  featured
                    ? "bg-brand/15 group-hover:bg-brand/20"
                    : "bg-surface group-hover:bg-brand/10",
                )}
              >
                {badge && (
                  <span className="absolute -right-2 -top-1.5 rounded-full border-[1.5px] border-canvas bg-danger-strong px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
                    {badge}
                  </span>
                )}
                <Icon className="size-[22px]" strokeWidth={1.7} aria-hidden />
              </span>
              <span className="text-[11px] font-semibold leading-tight text-navy">{title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
