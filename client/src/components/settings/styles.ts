/**
 * Settings panels: 24px radius, 0.5px brand border.
 * Not built on `card`: `cn(card, "rounded-3xl")` keeps both radius classes because tailwind-merge does not know `rounded-card`.
 */
export const panel =
  "rounded-3xl border-[0.5px] border-brand/20 bg-canvas shadow-[10px_10px_5px_0_rgba(0,0,0,0.02)]";
