import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Gift, Home, LifeBuoy, Smartphone, Tv, Zap } from "lucide-react";
import { LandingShell } from "@/components/landing/landing-shell";
import { Button } from "@/components/ui/button";

// Targets match the app sidebar and dashboard quick actions.
const quickLinks = [
  { href: "/airtime", label: "Airtime & Data", description: "Top up any network", Icon: Smartphone },
  { href: "/bills?category=electricity", label: "Electricity bills", description: "Pay your meter", Icon: Zap },
  { href: "/bills?category=cable", label: "TV & Cable subscription", description: "Renew your subscription", Icon: Tv },
  { href: "/gift-cards", label: "Gift Cards", description: "Buy and sell e-codes", Icon: Gift },
  { href: "/support", label: "Support", description: "Talk to a human", Icon: LifeBuoy },
] as const;

/**
 * Branded 404 (see FRONTEND_FIGMA_RECONCILIATION.md section 2). It inherits the landing visual
 * world: themed tokens, Sora headings and Space Grotesk numerals, so it reads as the same product.
 * A server component on purpose: the root not-found ships with every route, so importing the
 * interactive SiteNav/ThemeToggle here would bundle them app-wide.
 *
 * The middle digit is drawn as a hollow ring, so the missing page is the gap in "404". The floating
 * 3D coin (auth/coin-left.png) leans on the same "value took a wrong turn" idea.
 */
export function NotFoundView() {
  return (
    <LandingShell>
      <div className="flex min-h-dvh flex-col">
        <header className="px-4 pt-5 sm:px-6 sm:pt-8">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between">
            <Link href="/" aria-label="Wallecta home" className="block shrink-0">
              <Image
                src="/images/brand/wallecta-sidebar-logo.svg"
                alt="Wallecta"
                width={148}
                height={20}
                preload
                className="h-5 w-auto dark:brightness-0 dark:invert sm:h-6"
              />
            </Link>
            <Button asChild variant="navOutline" size="nav" className="text-sm">
              <Link href="/">
                <Home aria-hidden="true" className="size-4" /> Home
              </Link>
            </Button>
          </div>
        </header>

        <main className="relative flex flex-1 items-center justify-center px-4 py-16 sm:px-6">
          <Image
            src="/images/auth/coin-left.png"
            alt=""
            width={1024}
            height={1024}
            className="pointer-events-none absolute top-[16%] right-[6%] hidden size-32 -rotate-[18deg] drop-shadow-[0_20px_26px_rgba(6,6,74,0.18)] xl:block"
          />

          <div className="w-full max-w-[46rem] text-center">
            <p className="sr-only">Error 404</p>
            <div
              aria-hidden="true"
              className="flex items-center justify-center font-amount text-[clamp(5rem,22vw,13rem)] leading-none font-bold tracking-[-0.04em] text-heading"
            >
              <span>4</span>
              <span className="mx-[0.06em] inline-block size-[0.56em] rounded-full border-[0.07em] border-brand dark:border-lavender" />
              <span>4</span>
            </div>

            <h1 className="mt-4 text-[clamp(1.75rem,4vw,2.5rem)] leading-tight font-bold text-heading">
              This page has gone missing.
            </h1>
            <p className="mx-auto mt-3 max-w-[46ch] text-base leading-6 text-heading/70">
              The link may be broken or the page may have moved. Your wallet and balances are right
              where you left them. Pick a destination below, or head back home.
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button asChild variant="cta" className="h-14 w-full sm:w-[200px]">
                <Link href="/">Back to home</Link>
              </Button>
              <Button asChild variant="ctaOutline" className="h-14 w-full sm:w-[200px]">
                <Link href="/dashboard">Go to dashboard</Link>
              </Button>
            </div>

            <section aria-labelledby="popular-destinations" className="mt-12">
              <h2
                id="popular-destinations"
                className="text-[11px] font-semibold tracking-[0.18em] text-heading/50 uppercase"
              >
                Popular destinations
              </h2>
              <ul className="mt-4 grid grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
                {quickLinks.map(({ href, label, description, Icon }) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="group flex items-center gap-3.5 rounded-2xl border border-heading/10 bg-heading/[0.03] px-4 py-3 transition-colors hover:border-heading/25 hover:bg-heading/[0.06]"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand text-white">
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm leading-5 font-semibold text-heading">
                          {label}
                        </span>
                        <span className="block text-xs leading-4 text-heading/60">
                          {description}
                        </span>
                      </span>
                      <ArrowRight
                        aria-hidden="true"
                        className="ml-auto size-4 shrink-0 text-heading/40 transition-transform group-hover:translate-x-0.5"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </main>

        <footer className="px-4 pb-6 sm:px-6">
          <p className="mx-auto max-w-[1200px] text-center text-xs text-heading/50">
            Wallecta. Your digital value simplified.
          </p>
        </footer>
      </div>
    </LandingShell>
  );
}
