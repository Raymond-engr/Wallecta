"use client";

import Image from "next/image";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const providers = [
  { id: "google", label: "Login with Google", icon: "/images/icons/google.png" },
  { id: "apple", label: "Login with Apple", icon: "/images/icons/apple.png" },
] as const;

export function SocialAuthButtons() {
  return (
    // Figma: two 240px buttons, 8px apart, row starts 4px in from the form edge.
    <div className="grid gap-2 sm:ml-1 sm:grid-cols-2">
      {providers.map((provider) => (
        <Button
          key={provider.id}
          type="button"
          variant="outline"
          onClick={() => {
            // TODO: wire to the OAuth flow once /server exposes it.
            toast.info(`${provider.label.replace("Login with ", "")} sign-in is coming soon.`);
          }}
        >
          <Image src={provider.icon} alt="" width={24} height={24} />
          {provider.label}
        </Button>
      ))}
    </div>
  );
}
