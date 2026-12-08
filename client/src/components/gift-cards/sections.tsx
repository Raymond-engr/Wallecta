import Image from "next/image";
import { ArrowRight, ArrowUp, BriefcaseBusiness, Ellipsis, Gift, TrendingUp } from "lucide-react";
import { card } from "@/components/wallet/sections";
import { cn } from "@/lib/utils";
import { brands } from "./data";

export function Hero() {
  return (
    <header className={`${card} flex min-h-[120px] flex-wrap items-center justify-between gap-4 px-5 py-2 text-navy sm:px-[37px]`}>
      <div>
        <p className="font-menu text-xs font-medium">Gift Cards</p>
        <h1 className="text-4xl font-bold sm:text-5xl sm:leading-[48px]">Gift Cards</h1>
        <p className="max-w-[300px] font-menu text-xs font-medium leading-[18px]">
          Buy and sell gift cards from your favorite brands. Get the best rates, fast and securely.
        </p>
      </div>
      <Image src="/images/gift-cards/hero.png" alt="" width={139} height={116} className="hidden object-cover md:block" priority />
      <button type="button" className="flex h-12 w-40 items-center justify-center gap-2 rounded-lg bg-brand text-base font-semibold text-white shadow-[5px_5px_10px_0_rgba(0,0,0,0.1)] lg:mr-[220px]">
        Sell Gift Card <ArrowRight className="size-4" aria-hidden />
      </button>
    </header>
  );
}

const shortcuts = [
  { href: "#brands", title: "Sell Gift Card", text: "Convert your gift cards to cash at the best rates.", icon: Gift },
  { href: "#trades", title: "My Trades", text: "View and manage your gift card transactions.", icon: BriefcaseBusiness },
  { href: "#rates", title: "Rates", text: "Check current gift card rates and get the best deals.", icon: TrendingUp },
];

export function Shortcuts() {
  return (
    <nav aria-label="Gift card shortcuts" className="grid gap-[18px] sm:grid-cols-3">
      {shortcuts.map(({ href, title, text, icon: Icon }, i) => (
        <a key={href} href={href} className={cn(card, "flex min-h-[76px] items-center gap-3.5 rounded-lg px-2", i === 0 && "border-brand/20")}>
          <span className="grid size-[38px] shrink-0 place-items-center rounded-full bg-lavender/25 text-brand"><Icon className="size-6" strokeWidth={1.5} aria-hidden /></span>
          <span className="text-[10px]">
            <span className="block text-xs font-semibold leading-[18px]">{title}</span>
            {text}
          </span>
        </a>
      ))}
    </nav>
  );
}

export function Brands() {
  return (
    <section id="brands" className={`${card} rounded-lg px-[21px] pb-[22px] pt-1.5`}>
      <h2 className="text-xs font-semibold leading-[26px] text-navy">Popular Gift Card Categories</h2>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-1.5">
        {brands.map((b) => (
          <li key={b.name}>
            <button type="button" className="flex h-[105px] w-full flex-col rounded-lg border border-brand/20 p-1.5 text-left text-[8px]">
              <span className={cn("mx-auto grid h-8 w-12 place-items-center overflow-hidden rounded", b.tile)}>
                <Image src={b.logo} alt="" width={48} height={32} className="size-full object-contain" />
              </span>
              <span className="mt-1.5 text-xs font-semibold leading-[18px] text-navy">{b.name}</span>
              <span className="mt-1">{b.range}</span>
              <span className="mt-auto">{b.kind}</span>
            </button>
          </li>
        ))}
        <li>
          <button type="button" className="flex h-[105px] w-full flex-col items-center justify-center rounded-lg border border-brand/20 text-[8px]">
            <Ellipsis className="size-6 text-navy" aria-hidden />
            <span className="text-xs font-semibold text-navy">+10 more</span>
            Popular brands
          </button>
        </li>
      </ul>
    </section>
  );
}

export function Rates() {
  return (
    <section id="rates" className={`${card} rounded-lg bg-surface px-2.5 py-2.5`}>
      <div className="flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-full bg-lavender/40 text-brand"><TrendingUp className="size-4" aria-hidden /></span>
        <div>
          <h2 className="text-xs font-semibold leading-[18px]">Current Gift Card Rates</h2>
          <p className="text-[10px]">Live rates updated every few minutes</p>
        </div>
      </div>
      <ul className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(125px,1fr))] gap-2">
        {brands.filter((b) => b.rate).map((b) => (
          <li key={b.name} className="flex min-h-24 gap-1.5 rounded-lg bg-white p-2 text-[10px]">
            <span className={cn("grid size-8 shrink-0 place-items-center overflow-hidden rounded-full", b.name === "Amazon" && "bg-black")}>
              <Image src={b.logo} alt="" width={32} height={32} className="size-full object-contain" />
            </span>
            <div className="font-menu font-medium leading-[18px]">
              <p>{b.name}</p>
              <p>{b.rate}</p>
              <p className="flex items-center gap-0.5 text-xs text-success"><ArrowUp className="size-3" aria-label="Up" />{b.change}</p>
              <p>per $100</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
