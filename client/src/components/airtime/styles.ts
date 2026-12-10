import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";

/** Page-level cards: the shared `card` with the 0.5px brand outline (hero, purchase panel, transactions). */
export const outlined = cn(card, "border-[0.5px] border-brand/20");

/** White 12px cards nested beside the purchase panel (popular networks and plans). Shadow blur is 4px here. */
export const panel =
  "rounded-xl border-[0.5px] border-brand/20 bg-white shadow-[10px_10px_4px_0_rgba(0,0,0,0.02)]";

const button =
  "flex h-9 items-center justify-center gap-2 rounded-lg border-[0.5px] text-xs font-semibold transition-colors";
/** Compact 36px buttons. Hover colours are not in Figma. */
export const primaryButton = cn(button, "border-brand bg-brand text-white hover:bg-brand-hover");
export const outlineButton = cn(button, "border-brand/20 bg-white text-brand hover:bg-brand/5");

/** Form control box (select and phone). Children carry their own padding. */
export const field =
  "flex h-9 items-center rounded-md border-[0.5px] border-brand/20 bg-white text-[10px] text-navy focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/30";
