"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type PasswordInputProps = Omit<React.ComponentProps<typeof Input>, "type">;

/** Input with a show/hide toggle. Figma shows the "eye-off" icon while hidden. */
export function PasswordInput({ className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = React.useState(false);
  const Icon = visible ? Eye : EyeOff;

  return (
    <div className="relative">
      <Input
        type={visible ? "text" : "password"}
        className={cn("pr-14", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-[17px] my-auto grid size-6 place-content-center rounded text-ink-soft transition-colors hover:text-foreground"
      >
        <Icon className="size-6" strokeWidth={1.5} aria-hidden="true" />
      </button>
    </div>
  );
}
