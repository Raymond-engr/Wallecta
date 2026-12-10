"use client";

import { ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Figma 75:1282. TODO: open the live chat once there is one. */
export function StartChatButton() {
  return (
    <Button type="button" size="compact" className="w-48 gap-1" onClick={() => toast.info("Live chat is coming soon.")}>
      Start Chat <ArrowRight className="size-[18px]" aria-hidden />
    </Button>
  );
}
