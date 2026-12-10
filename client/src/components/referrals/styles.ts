/**
 * Referral panels: 24px radius, 0.5px brand border, 10px-blur shadow (Figma 76:1805).
 * The shared `card` is 16px with a 5px blur, so these are written out in full, as in `profile/styles.ts`.
 */
export const panel =
  "rounded-3xl border-[0.5px] border-brand/20 bg-canvas shadow-[10px_10px_10px_0_rgba(0,0,0,0.02)]";

/** Cards nested inside a panel: same radius and border, no shadow. */
export const innerCard = "rounded-3xl border-[0.5px] border-brand/20 bg-canvas";

/** Round tinted badge behind a card icon. Add the size and tint at the call site. */
export const iconBadge = "grid shrink-0 place-items-center rounded-full";
