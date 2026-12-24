"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Figma 76:1853. Copies `value` to the clipboard and shows "Copied" for two seconds. */
export function CopyLinkButton({
  value,
  disabled = false,
  className,
}: {
  value: string;
  disabled?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    return () => clearTimeout(timer.current);
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("Referral link copied");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy the link. Select it and copy it by hand.");
    }
  }

  const Icon = copied ? Check : Copy;

  return (
    <Button
      type="button"
      onClick={copy}
      disabled={disabled || !value}
      className={cn("w-full gap-1 rounded-lg px-0 sm:w-[120px]", className)}
    >
      <Icon className="size-[18px]" strokeWidth={1.5} aria-hidden />
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}
