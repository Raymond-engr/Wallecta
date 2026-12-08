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
      },
      size: {
        default: "h-14 px-6", // 56px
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
