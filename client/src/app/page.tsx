import type { Metadata } from "next";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { HeroStage } from "@/components/landing/hero-stage";
import { LandingShell } from "@/components/landing/landing-shell";
import { Services } from "@/components/landing/services";
import { SiteNav } from "@/components/landing/site-nav";
import { Testimonials } from "@/components/landing/testimonials";

export const metadata: Metadata = {
  title: { absolute: "Wallecta | Your digital value, simplified" },
};

/**
 * Figma 18:892 (hero, light) and 18:956 (hero, dark); 50:5134 (services, light) and 50:5104
 * (services, dark); 53:5247 (how it works, light) and 53:5167 (how it works, dark); 54:5413
 * (figures and testimonials, light) and 54:5326 (same, dark). Theme comes from the `dark` class
 * on <html>.
 */
export default function HomePage() {
  return (
    <LandingShell>
      <HeroStage>
        <SiteNav />
        <Hero />
      </HeroStage>
      <Services />
      <HowItWorks />
      <Testimonials />
    </LandingShell>
  );
}
