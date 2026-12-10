import Link from "next/link";
import { ChartNoAxesColumn, History, Wifi } from "lucide-react";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";

const actions = [
  { title: "Buy Airtime", text: "Top up instantly", href: "/airtime?tab=airtime#purchase", icon: ChartNoAxesColumn },
  { title: "Buy Data", text: "Stay Connected", href: "/airtime?tab=data#purchase", icon: Wifi },
  // The design labels this tile "Buy Crypto" with a history icon and "View all purchases". Read as a typo for the airtime counterpart of "Data History".
  { title: "Airtime History", text: "View all purchases", href: "/transactions", icon: History },
  { title: "Data History", text: "View all purchases", href: "/transactions", icon: History },
];

/** Figma 77:3206. */
export function QuickActions() {
  return (
    <section aria-labelledby="airtime-actions" className={cn(card, "min-h-[308px] px-[23px] pb-5 pt-4")}>
      <h2 id="airtime-actions" className="text-xs font-semibold leading-[18px] text-navy">Quick Actions</h2>
      <ul className="mt-2.5 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
        {actions.map(({ title, text, href, icon: Icon }) => (
          <li key={title}>
            <Link href={href} className="flex min-h-[115px] flex-col items-start rounded-card border-[0.5px] border-brand/5 bg-brand/[0.02] p-2.5 transition-colors hover:border-brand/30">
              <span className="grid size-12 place-items-center rounded-full bg-brand/5 text-brand"><Icon className="size-6" strokeWidth={1.5} aria-hidden /></span>
              <span className="mt-1.5 text-xs font-semibold leading-[18px] text-black">{title}</span>
              <span className="text-[10px] text-black">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
