"use client";

import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supportWhatsAppLink } from "./data";

/** Figma 75:1282. Falls back to WhatsApp until a chat provider is wired. */
export function StartChatButton() {
  return (
    <Button
      type="button"
      size="compact"
      className="w-full gap-1"
      onClick={() =>
        toast.info("Live chat is coming soon. WhatsApp us for a faster reply.", {
          action: {
            label: "Open WhatsApp",
            onClick: () => window.open(supportWhatsAppLink, "_blank", "noopener,noreferrer"),
          },
        })
      }
    >
      Start Chat <ArrowRight className="size-[18px]" aria-hidden />
    </Button>
  );
}
