import type { Metadata } from "next";
import { Hero } from "@/components/landing/hero";
import { HeroStage } from "@/components/landing/hero-stage";
import { LandingShell } from "@/components/landing/landing-shell";
import { Services } from "@/components/landing/services";
import { SiteNav } from "@/components/landing/site-nav";

export const metadata: Metadata = {
  title: { absolute: "Wallecta | Your digital value, simplified" },
};

/**
 * Figma 18:892 (hero, light) and 18:956 (hero, dark); 50:5134 (services, light) and 50:5104
 * (services, dark). Theme comes from the `dark` class on <html>.
 */
export default function HomePage() {
  return (
    <LandingShell>
      <HeroStage>
        <SiteNav />
        <Hero />
      </HeroStage>
      <Services />
    </LandingShell>
  );
}
