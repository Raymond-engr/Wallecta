import Link from "next/link";
import { FooterThemeSwitch } from "@/components/landing/footer-theme-switch";
import {
  FacebookIcon,
  InstagramIcon,
  LinkedinIcon,
  WallectaLockup,
  XIcon,
} from "@/components/landing/footer-icons";
import { Copyright } from "lucide-react";

// TODO: these routes arrive with later pages; only /gift-cards exists today.
const columns = [
  {
    title: "Products",
    position: "lg:absolute lg:top-[84px] lg:left-[36.632cqw]",
    links: [
      { label: "Gift Card", href: "/gift-cards" },
      { label: "Crypto", href: "/crypto" },
      { label: "Airtime & Data", href: "/airtime" },
    ],
  },
  {
    title: "Company",
    position: "lg:absolute lg:top-[84px] lg:left-[46.979cqw]",
    links: [
      { label: "About", href: "/about" },
      { label: "Careers", href: "/careers" },
      { label: "Blog", href: "/blog" },
    ],
  },
  {
    title: "Support",
    position: "lg:absolute lg:top-[84px] lg:left-[57.674cqw]",
    links: [
      { label: "Help Center", href: "/help" },
      { label: "Contact", href: "/contact" },
      { label: "FAQ", href: "/faq" },
    ],
  },
  {
    title: "Legal",
    position: "lg:absolute lg:top-[84px] lg:left-[67.465cqw]",
    links: [
      { label: "Terms of Service", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "AML & KYC Policy", href: "/aml-kyc" },
    ],
  },
] as const;

// TODO: replace the "#" placeholders with the real profile URLs.
const socials = [
  { label: "Wallecta on X", href: "#", Icon: XIcon },
  { label: "Wallecta on Facebook", href: "#", Icon: FacebookIcon },
  { label: "Wallecta on Instagram", href: "#", Icon: InstagramIcon },
  { label: "Wallecta on LinkedIn", href: "#", Icon: LinkedinIcon },
] as const;

/**
 * Site footer (Figma 64:148 dark / 65:333 light; the footer part starts 260px below the top of
 * those groups). Same layout in both themes. From lg every block sits at its Figma position on
 * the 1440 canvas: x as a share of the canvas width (cqw), y in px from the top of the footer.
 * Below lg the blocks stack and the link columns wrap into a grid.
 *
 * Link weight and colour differ per theme in the frames (regular black in light, semibold
 * lavender in dark), so they do here too.
 */
export function SiteFooter() {
  return (
    <footer className="bg-section dark:max-lg:bg-transparent">
      <div className="@container mx-auto max-w-[1440px]">
        <div className="relative flex flex-col gap-10 px-6 pt-12 pb-12 lg:block lg:h-[231px] lg:p-0">
          <div className="flex flex-col gap-4 lg:contents">
            <Link
              href="/"
              aria-label="Wallecta home"
              className="block w-fit text-cta lg:absolute lg:top-[81.7px] lg:left-[8.229cqw]"
            >
              <WallectaLockup className="h-auto w-[200px] lg:w-[252px]" />
            </Link>
            <p className="text-base leading-4 lg:absolute lg:top-[127px] lg:left-[8.507cqw]">
              Your digital value simplified
            </p>
          </div>

          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 lg:contents"
          >
            {columns.map((column) => (
              <div key={column.title} className={column.position}>
                <h2 className="text-lg leading-[18px] font-semibold">{column.title}</h2>
                <ul className="mt-2 text-[13px] leading-4 font-normal text-footer-link dark:font-semibold">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="hover:underline">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>

          <div className="flex flex-col items-start gap-5 lg:contents">
            <ul aria-label="Social media" className="flex items-center gap-4 text-heading dark:text-brand lg:absolute lg:top-[78px] lg:left-[82.986cqw]">
              {socials.map(({ label, href, Icon }) => (
                <li key={label} className="grid place-content-center">
                  <a href={href} aria-label={label} className="block">
                    <Icon />
                  </a>
                </li>
              ))}
            </ul>

            <p className="flex items-start gap-px text-[13px] leading-[13px] font-semibold lg:absolute lg:top-[111px] lg:left-[83.125cqw]">
              <Copyright aria-hidden="true" strokeWidth={1.5} className="size-4 shrink-0" />
              <span className="mt-[3px]">2026 copyright.</span>
            </p>

            <FooterThemeSwitch className="lg:absolute lg:top-[143px] lg:left-[82.014cqw]" />
          </div>
        </div>
      </div>
    </footer>
  );
}
