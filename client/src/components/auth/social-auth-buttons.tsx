"use client";

import Image from "next/image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const providers = [
  { id: "google", name: "Google", icon: "/images/icons/google.png", size: 24 },
  { id: "apple", name: "Apple", icon: "/images/icons/apple.png", size: 24 },
  { id: "facebook", name: "Facebook", icon: "/images/icons/facebook.png", size: 30 }, // Figma 29.66
  { id: "x", name: "X", icon: "/images/icons/x.png", size: 24 },
] as const;

type SocialAuthButtonsProps = {
  /** login: two labelled buttons. signup: four icon-only buttons. */
  mode: "login" | "signup";
};

export function SocialAuthButtons({ mode }: SocialAuthButtonsProps) {
  const isSignup = mode === "signup";
  const visible = isSignup ? providers : providers.slice(0, 2);

  return (
    <div
      className={cn(
        "grid gap-2",
        // login (Figma): two 240px buttons, 8px apart, row starts 4px in from the form edge.
        // signup (Figma 46:5032..5041): four 84px buttons spread over 498px (6px past the 492px form edge => 54px gaps);
        // it shrinks with a narrower form column instead of overflowing.
        isSignup
          ? "grid-cols-4 sm:flex sm:w-[min(498px,calc(100%+6px))] sm:justify-between"
          : "sm:ml-1 sm:grid-cols-2",
      )}
    >
      {visible.map((provider) => (
        <Button
          key={provider.id}
          type="button"
          variant="outline"
          aria-label={isSignup ? `Sign up with ${provider.name}` : undefined}
          className={cn(isSignup && "w-full rounded-lg px-0 sm:w-[84px]")}
          onClick={() => {
            // TODO: wire to the OAuth flow once /server exposes it.
            toast.info(`${provider.name} sign-in is coming soon.`);
          }}
        >
          <Image
            src={provider.icon}
            alt=""
            width={provider.size}
            height={provider.size}
          />
          {!isSignup && `Login with ${provider.name}`}
        </Button>
      ))}
    </div>
  );
}
