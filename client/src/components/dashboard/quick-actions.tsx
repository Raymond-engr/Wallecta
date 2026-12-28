"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  Bitcoin, ChevronRight, CreditCard, Gift, Globe, History, Plane,
  Smartphone, Trophy, Tv, Users, Wallet, Wifi, Zap,
  type LucideIcon,
} from "lucide-react";
import { isCompanion } from "@/lib/app-mode";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";

type ServiceItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  featured?: boolean;
  badge?: string;
};

const primaryServicesAll: ServiceItem[] = [
  { title: "Airtime", href: "/airtime", icon: Smartphone, featured: true },
  { title: "Data", href: "/airtime", icon: Wifi, featured: true },
  { title: "Gift Cards", href: "/gift-cards", icon: Gift, badge: "HOT" },
  { title: "Crypto", href: "/crypto", icon: Bitcoin },
  { title: "eSIM", href: "/esim", icon: Globe },
  { title: "Flights", href: "/flights", icon: Plane },
  { title: "Betting", href: "/bills?category=betting", icon: Trophy },
  { title: "Electricity", href: "/bills?category=electricity", icon: Zap },
];

const primaryServices = isCompanion
  ? primaryServicesAll.filter((item) => item.href !== "/crypto")
  : primaryServicesAll;

const secondaryServices: ServiceItem[] = [
  { title: "Virtual Card", href: "/cards", icon: CreditCard },
  { title: "TV Sub", href: "/bills?category=cable", icon: Tv },
  { title: "GOtv", href: "/bills?provider=gotv", icon: Tv },
  { title: "DStv", href: "/bills?provider=dstv", icon: Tv },
  { title: "StarTimes", href: "/bills?provider=startimes", icon: Tv },
  { title: "Refer & Earn", href: "/referrals", icon: Users },
  { title: "Wallet", href: "/wallet", icon: Wallet },
  { title: "History", href: "/transactions", icon: History },
];

const slides = [primaryServices, secondaryServices];

/** Swipeable 2-page service grid carousel without auto-switching. */
export function QuickActions() {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const goToSlide = (index: number) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, index));
    setActiveSlide(clamped);
    const el = trackRef.current;
    if (el) {
      el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
    }
  };

  const handleScroll = () => {
    const el = trackRef.current;
    if (!el || el.clientWidth === 0) return;
    const next = Math.round(el.scrollLeft / el.clientWidth);
    if (next !== activeSlide) {
      setActiveSlide(next);
    }
  };

  return (
    <section aria-labelledby="quick-actions" className={cn(card, "px-2.5 py-3 sm:px-3")}>
      <div className="flex items-center justify-between">
        <h2 id="quick-actions" className="text-sm font-bold text-navy">
          Services
        </h2>
        <button
          type="button"
          onClick={() => goToSlide(activeSlide === 0 ? 1 : 0)}
          aria-label={activeSlide === 0 ? "Show more services" : "Show primary services"}
          className="inline-flex items-center gap-0.5 text-xs font-semibold text-brand hover:underline lg:hidden"
        >
          <span>{activeSlide === 0 ? "More" : "Back"}</span>
          <ChevronRight
            className={cn("size-3.5 transition-transform", activeSlide === 1 && "rotate-180")}
            aria-hidden
          />
        </button>
      </div>

      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="mt-3 flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:grid lg:grid-cols-5 lg:gap-x-2 lg:gap-y-3 lg:overflow-visible lg:snap-none"
      >
        {slides.map((items, slideIndex) => (
          <ul
            key={slideIndex}
            className="grid w-full shrink-0 snap-start grid-cols-4 content-start gap-x-2 gap-y-3 lg:contents"
          >
            {items.map(({ title, href, icon: Icon, featured, badge }) => (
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
        ))}
      </div>

      <div className="mt-2 flex items-center justify-center gap-1.5 lg:hidden" role="tablist" aria-label="Services pages">
        {slides.map((_, index) => (
          <button
            key={index}
            type="button"
            role="tab"
            aria-selected={activeSlide === index}
            aria-label={index === 0 ? "Show primary services" : "Show more services"}
            onClick={() => goToSlide(index)}
            className={cn(
              "h-1.5 rounded-full transition-all",
              activeSlide === index ? "w-4 bg-brand" : "w-1.5 bg-navy/20 hover:bg-navy/35",
            )}
          />
        ))}
      </div>
    </section>
  );
}
