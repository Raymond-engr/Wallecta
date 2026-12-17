/** Underlined inline link, matching Figma's "underline, text-underline-position: from-font". */
export const underlineLink =
  "underline decoration-from-font [text-underline-position:from-font]";

/** Base surface for every card on the app pages. Override with `cn(card, "...")`. */
export const card =
  "rounded-card border border-navy/[0.03] bg-canvas shadow-[10px_10px_5px_0_rgba(0,0,0,0.02)]";

/** Standardized input / select control surface (`--radius-control` = 12px). */
export const control =
  "h-11 rounded-control border border-navy/15 bg-canvas text-xs text-navy outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand/15 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15";
