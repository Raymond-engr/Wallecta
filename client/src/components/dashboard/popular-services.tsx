import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { card } from "@/components/wallet/sections";

const services = [
  { title: "Gift Cards", text: "Buy and sell gift cards from your favourite brands.", cta: "Trade Gift Cards", href: "/gift-cards" },
  { title: "Crypto", text: "Buy, sell and trade cryptocurrencies with ease.", cta: "Trade Crypto", href: "/crypto" },
  { title: "Airtime", text: "Top up airtime for all networks instantly.", cta: "Buy Airtime", href: "/airtime" },
  { title: "Data", text: "Get data plans for all networks at the best rates.", cta: "Buy Data", href: "/airtime" },
];

/** Figma 18:395 (636x240). Cards are 140x180. */
export function PopularServices() {
  return (
    <section aria-labelledby="popular-services" className={`${card} pb-[31px] pl-7 pr-[21px] pt-1.5`}>
      <div className="flex h-[18px] items-center justify-between text-xs font-semibold">
        <h2 id="popular-services" className="text-navy">Popular Services</h2>
        <Link href="/services" className="flex items-center gap-1.5 text-brand">
          View all <ArrowRight className="size-3" aria-hidden />
        </Link>
      </div>
      <ul className="mt-[5px] grid grid-cols-2 gap-[9px] md:grid-cols-4">
        {services.map(({ title, text, cta, href }) => (
          <li key={title}>
            {/* The 75px of empty space above the title is in the Figma card (an icon slot left empty). Kept so spacing matches. */}
            <Link href={href} className="flex min-h-[180px] flex-col rounded-card border border-navy/[0.03] bg-canvas px-[13px] pb-[15px] pt-[75px] transition-colors hover:border-brand/40">
              <h3 className="text-xs font-semibold leading-[18px] text-navy">{title}</h3>
              <p className="max-w-[114px] text-[10px] leading-4 text-navy">{text}</p>
              <span className="mt-auto flex items-center justify-between text-[10px] leading-4 text-brand">
                {cta} <ArrowRight className="size-3" aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
