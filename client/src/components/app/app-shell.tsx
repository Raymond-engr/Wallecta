"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell, Bitcoin, ChartNoAxesColumn, ChevronRight, CreditCard, Gift, Globe,
  History, House, LayoutGrid, Plane, ReceiptText, Settings, Trophy, Tv, Users, Wallet, X, Zap,
} from "lucide-react";
import { isCompanion } from "@/lib/app-mode";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/store/hooks";

/**
 * Desktop sidebar primary items + mobile bottom bar (Home · Airtime · Gift Cards · Refer & Earn · More).
 */
const allDesktopPrimary = [
  { href: "/dashboard", label: "Home", desktopLabel: "Dashboard", icon: House },
  { href: "/airtime", label: "Airtime", desktopLabel: "Airtime & Data", icon: ChartNoAxesColumn },
  { href: "/bills?category=betting", label: "Betting", desktopLabel: "Betting", icon: Trophy },
  { href: "/bills?category=electricity", label: "Electricity", desktopLabel: "Electricity", icon: Zap },
  { href: "/bills?category=cable", label: "TV & Cable", desktopLabel: "TV & Cable", icon: Tv },
  { href: "/gift-cards", label: "Gift Cards", desktopLabel: "Gift Cards", icon: Gift },
  { href: "/crypto", label: "Crypto", desktopLabel: "Crypto", icon: Bitcoin },
];

const desktopPrimary = isCompanion
  ? allDesktopPrimary.filter((item) => item.href !== "/crypto")
  : allDesktopPrimary;

const mobilePrimary = [
  { href: "/dashboard", label: "Home", icon: House },
  { href: "/airtime", label: "Airtime", icon: ChartNoAxesColumn },
  { href: "/gift-cards", label: "Gift Cards", icon: Gift },
  { href: "/referrals", label: "Refer & Earn", icon: Users },
];

const desktopExtra = [
  { href: "/cards", label: "Virtual Cards", desktopLabel: "Virtual Cards", icon: CreditCard },
  { href: "/bills", label: "Bills", desktopLabel: "Bills & Utilities", icon: ReceiptText },
  { href: "/esim", label: "eSIMs", desktopLabel: "Travel eSIMs", icon: Globe },
  { href: "/flights", label: "Flights", desktopLabel: "Flights", icon: Plane },
  { href: "/referrals", label: "Referrals", desktopLabel: "Referrals", icon: Users },
];

const secondary = [
  { href: "/settings", label: "Settings", desktopLabel: "Settings", icon: Settings },
];

const allMoreServices = [
  { label: "Crypto", href: "/crypto", icon: Bitcoin },
  { label: "Virtual Cards", href: "/cards", icon: CreditCard },
  { label: "Betting", href: "/bills?category=betting", icon: Trophy },
  { label: "Electricity", href: "/bills?category=electricity", icon: Zap },
  { label: "TV & Cable", href: "/bills?category=cable", icon: Tv },
  { label: "eSIMs", href: "/esim", icon: Globe },
  { label: "Flights", href: "/flights", icon: Plane },
  { label: "Bills", href: "/bills", icon: ReceiptText },
  { label: "Wallet", href: "/wallet", icon: Wallet },
  { label: "History", href: "/transactions", icon: History },
  { label: "Settings", href: "/settings", icon: Settings },
];

const moreServices = isCompanion
  ? allMoreServices.filter((item) => item.href !== "/crypto")
  : allMoreServices;

const categoryBillPaths = ["/bills/betting", "/bills/electricity", "/bills/cable"];

function navTargetPath(href: string) {
  const category = href.match(/[?&]category=([^&]+)/)?.[1];
  if (category === "betting") return "/bills/betting";
  if (category === "electricity") return "/bills/electricity";
  if (category === "cable") return "/bills/cable";
  return href.split("?")[0];
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const user = useAppSelector((s) => s.auth.user);
  const [moreOpen, setMoreOpen] = useState(false);
  const isActive = (href: string) => {
    const target = navTargetPath(href);
    if (target === "/bills") {
      const isCategoryPage = categoryBillPaths.some(
        (path) => pathname === path || pathname.startsWith(`${path}/`),
      );
      return pathname === "/bills" || (pathname.startsWith("/bills/") && !isCategoryPage);
    }
    return pathname === target || pathname.startsWith(`${target}/`);
  };
  const isMoreActive =
    moreOpen ||
    ["/crypto", "/cards", "/bills", "/esim", "/flights", "/wallet", "/transactions", "/settings"].some(
      (href) => (href === "/bills" ? pathname === "/bills" || pathname.startsWith("/bills/") : isActive(href)),
    );
  const firstName = user?.firstName ?? "Vivian";
  const fullName = user ? `${user.firstName} ${user.lastName}` : "Vivian Verem";
  const accountLabel = user && user.kycTier >= 2 ? "Verified Account" : `Tier ${user?.kycTier ?? 0} Account`;

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  const sidebarLinks = (items: typeof desktopPrimary) =>
    items.map(({ href, desktopLabel, icon: Icon }) => (
      <li key={href} className="shrink-0">
        <Link
          href={href}
          aria-current={isActive(href) ? "page" : undefined}
          className={cn(
            "my-2 flex h-[38px] w-full items-center gap-4 whitespace-nowrap rounded-[32px] px-4 font-menu text-xs font-medium transition-colors",
            isActive(href) ? "bg-brand px-6 text-white" : "text-navy hover:bg-brand/10",
          )}
        >
          <Icon className="size-5" strokeWidth={1.5} aria-hidden />
          {desktopLabel}
        </Link>
      </li>
    ));

  return (
    <div id="app-shell" className="min-h-dvh bg-canvas lg:pl-[264px]">
      {/* Fixed desktop sidebar */}
      <aside className="hidden border-r border-navy/5 bg-surface px-[23px] py-7 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[264px] lg:overflow-y-auto">
        <Link href="/dashboard" className="ml-[19px] inline-block">
          <Image src="/images/brand/wallecta-sidebar-logo.svg" alt="Wallecta" width={146} height={24} />
        </Link>
        <nav aria-label="Main" className="mt-12">
          <ul>{sidebarLinks([...desktopPrimary, ...desktopExtra])}</ul>
          <hr className="mx-4 my-6 border-navy/10" />
          <ul>{sidebarLinks(secondary)}</ul>
        </nav>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* Topbar: no search bar; compact user pill on left, Notifications & Settings on right */}
        <header className="sticky top-0 z-30 flex min-h-[64px] items-center justify-between gap-3 border-b border-navy/5 bg-surface/95 px-4 backdrop-blur-md lg:min-h-[76px] lg:pl-10 lg:pr-[30px]">
          <Link href="/settings?section=account" className="flex min-w-0 items-center gap-2.5 rounded-full py-1 pr-2 transition-colors hover:bg-brand/5">
            <Image src="/images/app/avatar.png" alt={fullName} width={38} height={38} className="size-[38px] shrink-0 rounded-full bg-brand" />
            <div className="min-w-0 text-xs text-navy">
              <p className="truncate font-semibold leading-tight">Hi, {firstName}</p>
              <p className="flex items-center gap-0.5 text-[11px] font-medium text-brand">
                {accountLabel} <ChevronRight className="size-3" aria-hidden />
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Notifications"
              className="relative grid size-9 place-items-center rounded-full border border-navy/10 bg-canvas text-navy transition-colors hover:bg-brand/10"
            >
              <Bell className="size-[18px]" strokeWidth={1.6} aria-hidden />
              <span className="absolute right-2 top-2 size-2 rounded-full bg-danger" />
            </button>
            <Link
              href="/settings"
              aria-label="Settings"
              aria-current={isActive("/settings") ? "page" : undefined}
              className={cn(
                "grid size-9 place-items-center rounded-full border transition-colors",
                isActive("/settings")
                  ? "border-brand bg-brand text-white"
                  : "border-navy/10 bg-canvas text-navy hover:bg-brand/10",
              )}
            >
              <Settings className="size-[18px]" strokeWidth={1.6} aria-hidden />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 pb-24 lg:px-10 lg:pb-8 lg:pt-6">
          <div className="mx-auto w-full max-w-[820px]">{children}</div>
        </main>
      </div>

      {/* Mobile bottom navigation bar: Home · Airtime · Gift Cards · Refer & Earn · More */}
      <nav
        aria-label="Primary Mobile Navigation"
        className="fixed inset-x-0 bottom-0 z-30 grid h-[70px] grid-cols-5 border-t border-navy/10 bg-canvas/95 px-1.5 pb-2 pt-1.5 backdrop-blur-md lg:hidden"
      >
        {mobilePrimary.map(({ href, label, icon: Icon }) => {
          const active = isActive(href) && !moreOpen;
          return (
            <Link
              key={href}
              href={href}
              onClick={() => setMoreOpen(false)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 font-menu text-[11px] transition-colors",
                active ? "font-bold text-brand" : "font-semibold text-navy/65 hover:text-navy",
              )}
            >
              <span className={cn("grid place-items-center rounded-full px-3 py-1 transition-colors", active && "bg-brand/10")}>
                <Icon className="size-5" strokeWidth={active ? 2 : 1.6} aria-hidden />
              </span>
              <span className="truncate">{label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen((prev) => !prev)}
          aria-expanded={moreOpen}
          aria-controls="mobile-more-sheet"
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 font-menu text-[11px] transition-colors",
            isMoreActive ? "font-bold text-brand" : "font-semibold text-navy/65 hover:text-navy",
          )}
        >
          <span className={cn("grid place-items-center rounded-full px-3 py-1 transition-colors", isMoreActive && "bg-brand/10")}>
            <LayoutGrid className="size-5" strokeWidth={isMoreActive ? 2 : 1.6} aria-hidden />
          </span>
          <span className="truncate">More</span>
        </button>
      </nav>

      {/* Minimal short bottom sheet for "More" services */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-navy/40 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <section
            id="mobile-more-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="More services"
            onClick={(e) => e.stopPropagation()}
            className="w-full rounded-t-[24px] border-t border-navy/10 bg-canvas px-4 pb-6 pt-3 shadow-[0_-12px_36px_rgba(6,6,74,0.18)]"
          >
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-navy/15" aria-hidden />
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-navy">More Services</h2>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close more services"
                className="grid size-11 place-items-center rounded-full bg-surface text-navy transition-colors hover:bg-brand/10"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>

            <ul className="mt-4 grid grid-cols-4 gap-x-2 gap-y-3.5">
              {moreServices.map(({ label, href, icon: Icon }) => {
                const active = isActive(href);
                return (
                  <li key={label}>
                    <Link
                      href={href}
                      onClick={() => setMoreOpen(false)}
                      aria-current={active ? "page" : undefined}
                      className="flex flex-col items-center gap-1.5 py-1 text-center"
                    >
                      <span
                        className={cn(
                          "grid size-11 place-items-center rounded-2xl transition-transform active:scale-95",
                          active ? "bg-brand text-white" : "bg-surface text-brand",
                        )}
                      >
                        <Icon className="size-5" strokeWidth={1.7} aria-hidden />
                      </span>
                      <span
                        className={cn(
                          "text-[11px] leading-tight",
                          active ? "font-bold text-brand" : "font-semibold text-navy",
                        )}
                      >
                        {label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
