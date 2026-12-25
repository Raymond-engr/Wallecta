import Image from "next/image";
import Link from "next/link";
import { LandingShell } from "@/components/landing/landing-shell";
import { SiteFooter } from "@/components/landing/site-footer";

/** Shared frame for the public legal pages: the brand header, the page, and the site footer. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return (
    <LandingShell>
      <div className="flex min-h-dvh flex-col">
        <header className="px-4 pt-5 sm:px-6 sm:pt-8">
          <div className="mx-auto flex max-w-[860px] items-center justify-between">
            <Link href="/" aria-label="Wallecta home" className="block shrink-0">
              <Image
                src="/images/brand/wallecta-sidebar-logo.svg"
                alt="Wallecta"
                width={148}
                height={20}
                className="h-5 w-auto dark:brightness-0 dark:invert sm:h-6"
              />
            </Link>
            <Link href="/" className="text-sm text-brand hover:underline">
              Back to home
            </Link>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </div>
    </LandingShell>
  );
}
