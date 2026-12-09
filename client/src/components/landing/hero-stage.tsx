import { LandingGlows } from "@/components/landing/landing-glows";

/**
 * The hero's 1440 x 1024 design canvas (Figma 18:892 light / 18:956 dark).
 * The @container wrapper is the reference for the hero's container units:
 * type and artwork scale down with the viewport. Page glows live here so they
 * stay in the hero's corners instead of following the sections below it.
 */
export function HeroStage({ children }: { children: React.ReactNode }) {
  return (
    <div className="@container relative mx-auto max-w-[1440px]">
      <div className="relative lg:min-h-[71.111cqw]">
        <LandingGlows />
        {children}
      </div>
    </div>
  );
}
