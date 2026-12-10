"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Menu, X } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// TODO: Products / How it works / About point at sections that arrive with later frames.
const links = [
  { label: "Home", href: "/", current: true, width: "w-[57px]" },
  { label: "Products", href: "#products", chevron: true },
  { label: "How it works", href: "#how-it-works", width: "w-[121px]" },
  { label: "About", href: "#about", width: "w-[62px]" },
] as const;

function Logo() {
  // Light and dark use different Figma exports (blue vs white).
  return (
    <Link href="/" aria-label="Wallecta home" className="block shrink-0">
      <Image
        src="/images/brand/wallecta-logo-nav.svg"
        alt="Wallecta"
        width={77}
        height={28}
        preload
        className="h-auto w-14 sm:w-[77px] dark:hidden"
      />
      <Image
        src="/images/brand/wallecta-logo-nav-dark.svg"
        alt="Wallecta"
        width={82}
        height={29}
        className="hidden h-auto w-14 max-w-none sm:w-[82px] xl:-ml-[3px] dark:block"
      />
    </Link>
  );
}

/**
 * Floating pill navbar (Figma 18:895 light / 18:958 dark). A 1200 x 76 pill: logo, four links, theme
 * switch, "Log in" and "Get Started". The full layout needs 1200px, so it
 * shows from xl up; below that it collapses to logo, switch, "Get Started"
 * and a menu button (the collapsed design is not in Figma).
 */
export function SiteNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="relative z-20 px-3 pt-4 sm:px-6 sm:pt-6 xl:pt-[58px]">
      <div className="relative mx-auto max-w-[1200px]">
        <div className="flex h-11 items-center sm:h-16 sm:rounded-full sm:bg-nav-surface sm:px-5 sm:shadow-[10px_10px_5px_2px_rgba(0,0,0,0.02)] xl:h-[76px] xl:px-0">
          {/* Desktop */}
          {/* Fixed-width slot: the dark logo is wider than the light one but must not shift the links. */}
          <div className="ml-[25px] hidden w-[77px] shrink-0 xl:block">
            <Logo />
          </div>

          <nav aria-label="Primary" className="ml-[101px] hidden xl:block">
            <ul className="flex items-center gap-14 text-base leading-4 font-semibold text-heading">
              {links.map((link) => (
                <li key={link.label} className={cn("relative", "width" in link && link.width)}>
                  <Link
                    href={link.href}
                    aria-current={"current" in link ? "page" : undefined}
                    className={cn(
                      "relative isolate block",
                      // Figma: 76 x 40 brand pill behind "Home"
                      "current" in link &&
                        "text-white before:absolute before:-inset-y-3 before:-right-[6px] before:-left-[13px] before:-z-10 before:rounded-full before:bg-brand before:content-['']",
                    )}
                  >
                    {link.label}
                  </Link>
                  {"chevron" in link && (
                    <ChevronDown
                      aria-hidden="true"
                      className="absolute top-1/2 left-full ml-[11px] size-[18px] -translate-y-1/2"
                    />
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto mr-[15px] hidden items-center xl:flex">
            <ThemeToggle />
            <Button asChild variant="navOutline" size="nav" className="ml-8 w-[160px]">
              <Link href="/login">Log in</Link>
            </Button>
            <Button asChild variant="navCta" size="nav" className="ml-3 w-[160px]">
              <Link href="/signup">Get Started</Link>
            </Button>
          </div>

          {/* Below xl */}
          <div className="flex w-full items-center justify-between xl:hidden">
            <Logo />
            <div className="flex items-center gap-0 sm:gap-3">
              <ThemeToggle />
              <Button asChild variant="navCta" size="nav" className="hidden px-6 sm:inline-flex">
                <Link href="/signup">Get Started</Link>
              </Button>
              <button
                type="button"
                onClick={() => setOpen((current) => !current)}
                aria-expanded={open}
                aria-controls="mobile-menu"
                aria-label={open ? "Close menu" : "Open menu"}
                className="-mr-2 grid size-11 place-content-center rounded-full text-heading sm:mr-0"
              >
                {open ? <X className="size-6" aria-hidden="true" /> : <Menu className="size-6" aria-hidden="true" />}
              </button>
            </div>
          </div>
        </div>

        {open && (
          <div
            id="mobile-menu"
            className="absolute inset-x-0 top-[calc(100%+8px)] rounded-3xl bg-nav-surface p-4 shadow-[10px_10px_5px_2px_rgba(0,0,0,0.04)] xl:hidden"
          >
            <ul className="flex flex-col text-base leading-4 font-semibold text-heading">
              {links.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    aria-current={"current" in link ? "page" : undefined}
                    className="block rounded-2xl px-4 py-3.5 aria-[current=page]:bg-brand aria-[current=page]:text-white"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-2 grid gap-3 sm:hidden">
              <Button asChild variant="navOutline" size="nav" className="w-full">
                <Link href="/login">Log in</Link>
              </Button>
              <Button asChild variant="navCta" size="nav" className="w-full">
                <Link href="/signup">Get Started</Link>
              </Button>
            </div>
            <div className="mt-2 hidden sm:block">
              <Button asChild variant="navOutline" size="nav" className="w-full">
                <Link href="/login">Log in</Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
