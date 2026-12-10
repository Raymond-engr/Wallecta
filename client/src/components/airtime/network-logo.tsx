import Image from "next/image";
import { cn } from "@/lib/utils";
import type { Network } from "./data";

/** Round network badge. Pass the size (and any other shape, e.g. `rounded-sm`) in `className`. */
export function NetworkLogo({ network, className }: { network: Network; className?: string }) {
  return (
    <span className={cn("relative block shrink-0 overflow-hidden rounded-full", network.tone, className)}>
      <Image src={network.logo} alt="" fill sizes="44px" className={network.fit} />
    </span>
  );
}
