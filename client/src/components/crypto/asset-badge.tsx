import type { CryptoAssetId } from "@/types/api/services";
import { cn } from "@/lib/utils";

const ASSET_STYLES: Record<CryptoAssetId, { bg: string; text: string; symbol: string }> = {
  USDT: { bg: "bg-[#26A17B]", text: "text-white", symbol: "₮" },
  USDC: { bg: "bg-[#2775CA]", text: "text-white", symbol: "$" },
  BTC: { bg: "bg-[#F7931A]", text: "text-white", symbol: "₿" },
  SOL: { bg: "bg-[#141B34]", text: "text-[#14F195]", symbol: "◎" },
};

export function CryptoAssetBadge({
  asset,
  size = "md",
}: {
  asset: CryptoAssetId;
  size?: "sm" | "md";
}) {
  const style = ASSET_STYLES[asset];
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-amount font-bold shadow-xs",
        size === "sm" ? "size-8 text-xs" : "size-9 text-sm",
        style.bg,
        style.text,
      )}
    >
      {style.symbol}
    </span>
  );
}
