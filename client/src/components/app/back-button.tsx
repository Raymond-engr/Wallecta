import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const baseStyles =
  "inline-flex h-10 w-14 shrink-0 items-center justify-center rounded-full border border-navy/10 bg-surface text-navy transition-colors hover:border-brand/25 hover:bg-brand/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

type BackButtonProps = {
  ariaLabel: string;
  className?: string;
} & (
  | { href: string; onClick?: never }
  | { href?: never; onClick: () => void }
);

export function BackButton({ ariaLabel, className, href, onClick }: BackButtonProps) {
  if (href) {
    return (
      <Link href={href} aria-label={ariaLabel} className={cn(baseStyles, className)}>
        <ArrowLeft className="size-5" aria-hidden="true" />
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} aria-label={ariaLabel} className={cn(baseStyles, className)}>
      <ArrowLeft className="size-5" aria-hidden="true" />
    </button>
  );
}
