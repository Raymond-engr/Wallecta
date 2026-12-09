import { LandingGlows } from "@/components/landing/landing-glows";

/**
 * Themed page frame for the landing page (Figma 18:892 light / 18:956 dark).
 * The @container wrapper is the 1440px design canvas: hero type and artwork
 * are expressed in container units so they scale down with the viewport.
 */
export function LandingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate min-h-dvh overflow-clip bg-page text-heading dark:[--ring:var(--color-white)] dark:[color-scheme:dark]">
      <div className="@container relative mx-auto max-w-[1440px]">
        <div className="relative lg:min-h-[71.111cqw]">
          <LandingGlows />
          {children}
        </div>
      </div>
    </div>
  );
}
