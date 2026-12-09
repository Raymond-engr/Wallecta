import type { Metadata } from "next";
import { Hero } from "@/components/landing/hero";
import { LandingShell } from "@/components/landing/landing-shell";
import { SiteNav } from "@/components/landing/site-nav";

export const metadata: Metadata = {
  title: { absolute: "Wallecta | Your digital value, simplified" },
};

/** Figma 18:892 (light) and 18:956 (dark). Theme comes from the `dark` class on <html>. */
export default function HomePage() {
  return (
    <LandingShell>
      <SiteNav />
      <Hero />
    </LandingShell>
  );
}
