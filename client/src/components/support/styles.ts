/**
 * Support panels. Not built on `card`: the frame uses 12px and 24px radii with a 0.5px brand border,
 * and `cn(card, "rounded-3xl")` keeps both radius classes because tailwind-merge does not know `rounded-card`.
 */
export const contactCard =
  "rounded-xl border-[0.5px] border-brand/20 bg-canvas shadow-[10px_10px_10px_0_rgba(0,0,0,0.02)]";

export const faqPanel = "rounded-3xl border-[0.5px] border-brand/20 bg-canvas";

export const helpPanel =
  "rounded-3xl border-[0.5px] border-brand/20 bg-surface shadow-[10px_10px_10px_0_rgba(0,0,0,0.05)]";
