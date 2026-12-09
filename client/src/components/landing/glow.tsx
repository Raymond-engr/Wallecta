import { cn } from "@/lib/utils";

type GlowProps = {
  /**
   * soft:   brand @ 50%, blur 100px  (Figma "Ellipse 61" / "Ellipse 60": layer blur 200)
   * strong: brand @ 100%, blur 400px (Figma "Ellipse 30": layer blur 800)
   * Figma's layer-blur radius is twice the CSS blur value.
   */
  variant: "soft" | "strong";
  /** Position/size of the Figma node (use cqw()). */
  style: React.CSSProperties;
  className?: string;
};

/** Soft blurred brand-colour circle behind the hero. Decorative, pure CSS. */
export function Glow({ variant, style, className }: GlowProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute rounded-full",
        variant === "soft" ? "bg-brand/50 blur-[100px]" : "bg-brand blur-[400px]",
        className,
      )}
      style={style}
    />
  );
}
