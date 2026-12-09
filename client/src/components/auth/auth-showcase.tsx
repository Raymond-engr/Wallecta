/**
 * Brand panel frame (Figma "Frame 427318306", 686x976, radius 38, fill #2F2FE4)
 * plus the shared repeating-W background. Each auth page passes its own
 * artwork as children (see login-art.tsx, signup-art.tsx).
 *
 * Artwork positioned in px against the 686px-wide panel can use `cq()` to
 * convert to container-query width units, so it scales with the panel.
 */
export const PANEL_WIDTH = 686;
export const cq = (px: number) => `${((px / PANEL_WIDTH) * 100).toFixed(3)}cqw`;

export function AuthShowcase({ children }: { children?: React.ReactNode }) {
  return (
    <aside
      aria-hidden="true"
      className="@container relative hidden shrink-0 overflow-hidden rounded-panel bg-brand lg:sticky lg:top-6 lg:my-6 lg:block lg:h-[calc(100dvh-3rem)] lg:w-[47.639vw] lg:max-w-[686px]"
    >
      {/* Background pattern: exported from Figma (see public/images/ASSETS.md). */}
      <div className="absolute inset-0 bg-[url('/images/auth/pattern-bg.png')] bg-cover bg-center" />
      {children}
    </aside>
  );
}
