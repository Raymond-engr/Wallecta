/**
 * Themed page frame for the landing page (Figma 18:892 / 50:5134 light, 18:956 / 50:5104 dark).
 * It only paints the page colour and sets the theme-aware text colour; every
 * section brings its own 1440px canvas (see HeroStage and Services).
 */
export function LandingShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative isolate min-h-dvh overflow-clip bg-page text-heading dark:[--ring:var(--color-white)] dark:[color-scheme:dark]">
      {children}
    </div>
  );
}
