import type { Metadata } from "next";
import { Brands, Hero, Rates, Shortcuts } from "@/components/gift-cards/sections";
import { Aside } from "@/components/gift-cards/aside";
import { Regions } from "@/components/gift-cards/regions";
import { Trades } from "@/components/gift-cards/trades";

export const metadata: Metadata = { title: "Gift Cards" };

export default function GiftCardsPage() {
  return (
    <div className="grid grid-cols-1 gap-2">
      <Hero />
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,718fr)_minmax(0,360fr)]">
        <div className="grid grid-cols-1 min-w-0 gap-2">
          <Shortcuts />
          <Brands />
          <Regions />
          <Rates />
          <Trades />
        </div>
        <Aside />
      </div>
    </div>
  );
}
