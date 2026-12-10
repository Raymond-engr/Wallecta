import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-3 whitespace-nowrap rounded-control border text-base leading-4 transition-colors disabled:pointer-events-none disabled:opacity-60 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // Figma: "Frame 427318315" (Login button)
        default:
          "border-brand bg-brand font-semibold text-brand-foreground hover:bg-brand-hover hover:border-brand-hover",
        // Figma: "Frame 427318307 / 308" (social buttons)
        outline:
          "border-line bg-background font-normal text-foreground hover:bg-black/[0.03]",

        // Figma: support page "Send Email", "Call Now", "Browse FAQs" (tinted, 0.5px brand border)
        soft:
          "border-[0.5px] border-brand/20 bg-brand/5 font-semibold text-brand hover:bg-brand/10",

        // Landing page. Pill buttons; colours come from the themed tokens.
        // Figma: hero "Get Started" (200x56, soft shadow)
        cta: "rounded-full border-cta bg-cta font-semibold text-cta-foreground shadow-[5px_10px_5px_rgba(0,0,0,0.05)] hover:opacity-90",
        // Figma: hero "Explore Services"
        ctaOutline:
          "rounded-full border-[length:var(--outline-width)] border-outline-line bg-transparent font-semibold text-outline-foreground shadow-[5px_10px_5px_rgba(0,0,0,0.1)] hover:bg-outline-foreground/10",
        // Figma: navbar "Get Started"
        navCta:
          "rounded-full border-brand bg-nav-cta font-semibold text-nav-cta-foreground hover:opacity-90",
        // Figma: navbar "Log in"
        navOutline:
          "rounded-full border-[length:var(--outline-width)] border-outline-line bg-transparent font-semibold text-outline-foreground hover:bg-outline-foreground/10",
      },
      size: {
        default: "h-14 px-6", // 56px
        nav: "h-11 px-8", // 44px, navbar buttons
        compact: "h-12 px-6", // 48px, buttons inside the app pages
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
