import Image from "next/image";
import type { CryptoAssetId } from "@/types/api/services";
import { cn } from "@/lib/utils";

const ASSET_STYLES: Record<
  CryptoAssetId,
  { bg: string; text: string; symbol: string; logo?: string; fit?: string }
> = {
  USDT: {
    bg: "bg-[#26A17B]/12",
    text: "text-white",
    symbol: "₮",
    logo: "/images/crypto/coins/tether.png",
    fit: "object-cover",
  },
  USDC: { bg: "bg-[#2775CA]", text: "text-white", symbol: "$" },
  BTC: {
    bg: "bg-[#F7931A]/12",
    text: "text-white",
    symbol: "₿",
    logo: "/images/crypto/coins/bitcoin.png",
    fit: "object-cover",
  },
  SOL: {
    bg: "bg-[#141B34]",
    text: "text-[#14F195]",
    symbol: "◎",
    logo: "/images/crypto/coins/solana.png",
    fit: "object-contain p-1.5",
  },
};

export function CryptoAssetBadge({
  asset,
  size = "md",
}: {
  asset: CryptoAssetId;
  size?: "sm" | "md";
}) {
  const style = ASSET_STYLES[asset];
  const sizeClass = size === "sm" ? "size-8 text-xs" : "size-9 text-sm";

  if (style.logo) {
    return (
      <span
        aria-hidden
        className={cn(
          "relative grid shrink-0 place-items-center overflow-hidden rounded-full shadow-xs",
          sizeClass,
          style.bg,
        )}
      >
        <Image
          src={style.logo}
          alt=""
          fill
          sizes="36px"
          className={style.fit ?? "object-cover"}
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-amount font-bold shadow-xs",
        sizeClass,
        style.bg,
        style.text,
      )}
    >
      {style.symbol}
    </span>
  );
}
