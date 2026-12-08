"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight, Bell, Bitcoin, ChartNoAxesColumn, ChevronDown, Gift, Headset,
  House, Search, Settings, User, Users, Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

const primary = [
  { href: "/dashboard", label: "Dashboard", icon: House },
  { href: "/wallet", label: "Wallet", icon: Wallet },
  { href: "/gift-cards", label: "Gift Cards", icon: Gift },
  { href: "/crypto", label: "Crypto", icon: Bitcoin },
  { href: "/airtime", label: "Airtime & Data", icon: ChartNoAxesColumn },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/referrals", label: "Referrals", icon: Users },
  { href: "/support", label: "Support", icon: Headset },
];
const secondary = [
  { href: "/settings", label: "Settings", icon: Settings },
  { href: "/profile", label: "Profile", icon: User },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const links = (items: typeof primary) =>
    items.map(({ href, label, icon: Icon }) => (
      <li key={href} className="shrink-0">
        <Link
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={cn(
            "flex h-[34px] w-fit items-center gap-4 whitespace-nowrap rounded-[32px] px-4 font-menu text-xs font-medium lg:my-3",
            pathname === href ? "bg-brand px-6 text-white" : "hover:bg-brand/10",
          )}
        >
          <Icon className="size-6" strokeWidth={1.5} aria-hidden />
          {label}
        </Link>
      </li>
    ));

  return (
    <div className="min-h-dvh bg-canvas lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
      <aside className="min-w-0 bg-surface px-4 py-4 lg:px-[23px] lg:py-7">
        <Image src="/images/brand/wallecta-sidebar-logo.svg" alt="Wallecta" width={146} height={24} className="ml-[19px]" />
        <nav aria-label="Main" className="mt-4 overflow-x-auto lg:mt-12">
          <ul className="flex lg:block">{links(primary)}</ul>
          <hr className="mx-4 my-6 hidden lg:block" />
          <ul className="flex lg:block">{links(secondary)}</ul>
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="flex min-h-[76px] items-center gap-4 bg-surface px-4 lg:pl-10 lg:pr-[30px]">
          <label className="flex h-12 w-full max-w-[378px] items-center gap-3.5 rounded-full border border-black/35 px-4">
            <Search className="size-6 shrink-0" strokeWidth={1.5} aria-hidden />
            <input
              type="search"
              aria-label="Search"
              placeholder="Search for services, gift cards, or anything..."
              className="w-full min-w-0 bg-transparent text-xs font-semibold outline-none placeholder:text-navy/30"
            />
          </label>
          <button type="button" aria-label="Notifications" className="relative ml-auto">
            <Bell className="size-6" strokeWidth={1.5} />
            <span className="absolute right-0.5 top-0 size-2 rounded-full bg-danger" />
          </button>
          <Image src="/images/app/avatar.png" alt="" width={40} height={40} className="shrink-0 rounded-full bg-brand" />
          <div className="hidden text-xs text-navy sm:block">
            <p className="font-semibold">Vivian Verem</p>
            <p className="flex items-center gap-1">Verified Account <ChevronDown className="size-3" aria-hidden /></p>
          </div>
        </header>
        <main className="p-4 lg:pb-6 lg:pl-10 lg:pr-[30px] lg:pt-6">{children}</main>
      </div>
    </div>
  );
}
