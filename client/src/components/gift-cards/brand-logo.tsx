import Image from "next/image";
import { Check } from "lucide-react";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { GiftCardBrandId } from "@/types/api/services";

type BrandTheme = {
  logo?: string;
  tileClass: string;
  short: string;
  cardSurface: string;
  accentGlow: string;
  titleColor: string;
  ratePill: string;
  chipColor: string;
};

const brandMeta: Record<GiftCardBrandId, BrandTheme> = {
  amazon: {
    logo: "/images/gift-cards/brands/amazon.png",
    tileClass: "bg-[#141b34]",
    short: "AMZ",
    cardSurface: "bg-gradient-to-br from-[#19223c] via-[#13192b] to-[#0b0f1c] border-[#2d3a5e]",
    accentGlow: "bg-[radial-gradient(circle_at_88%_14%,rgba(255,153,0,0.28),transparent_55%)]",
    titleColor: "text-white",
    ratePill: "bg-white/14 text-white",
    chipColor: "text-white/65",
  },
  apple: {
    logo: "/images/gift-cards/brands/apple.png",
    tileClass: "bg-[#eef0f6]",
    short: "APL",
    cardSurface: "bg-gradient-to-br from-[#ffffff] via-[#f3f5fb] to-[#e4e8f4] border-navy/15",
    accentGlow: "bg-[radial-gradient(circle_at_88%_14%,rgba(47,47,228,0.12),transparent_55%)]",
    titleColor: "text-navy",
    ratePill: "bg-brand/10 text-brand",
    chipColor: "text-navy/60",
  },
  steam: {
    logo: "/images/gift-cards/brands/steam.png",
    tileClass: "bg-[#171a21]",
    short: "STM",
    cardSurface: "bg-gradient-to-br from-[#1f293d] via-[#171e2e] to-[#0f1420] border-[#314162]",
    accentGlow: "bg-[radial-gradient(circle_at_88%_14%,rgba(102,192,244,0.26),transparent_55%)]",
    titleColor: "text-white",
    ratePill: "bg-white/14 text-white",
    chipColor: "text-white/65",
  },
  "google-play": {
    logo: "/images/gift-cards/brands/google-play.png",
    tileClass: "bg-white",
    short: "GP",
    cardSurface: "bg-gradient-to-br from-[#ffffff] via-[#f5fbf9] to-[#e9f5f0] border-navy/12",
    accentGlow: "bg-[radial-gradient(circle_at_88%_14%,rgba(20,174,92,0.14),transparent_55%)]",
    titleColor: "text-navy",
    ratePill: "bg-brand/10 text-brand",
    chipColor: "text-navy/60",
  },
  sephora: {
    tileClass: "bg-[#141b34]",
    short: "SEP",
    cardSurface: "bg-gradient-to-br from-[#232028] via-[#16141a] to-[#0b0a0e] border-[#3c3645]",
    accentGlow: "bg-[radial-gradient(circle_at_88%_14%,rgba(244,114,182,0.22),transparent_55%)]",
    titleColor: "text-white",
    ratePill: "bg-white/14 text-white",
    chipColor: "text-white/65",
  },
  "razer-gold": {
    tileClass: "bg-[#132414]",
    short: "RZR",
    cardSurface: "bg-gradient-to-br from-[#132917] via-[#0d1d10] to-[#081209] border-[#244d2b]",
    accentGlow: "bg-[radial-gradient(circle_at_88%_14%,rgba(68,214,44,0.24),transparent_55%)]",
    titleColor: "text-white",
    ratePill: "bg-white/14 text-white",
    chipColor: "text-white/65",
  },
  nike: {
    tileClass: "bg-[#141b34]",
    short: "NKE",
    cardSurface: "bg-gradient-to-br from-[#1c202a] via-[#13161d] to-[#090b0f] border-[#313748]",
    accentGlow: "bg-[radial-gradient(circle_at_88%_14%,rgba(255,255,255,0.16),transparent_55%)]",
    titleColor: "text-white",
    ratePill: "bg-white/14 text-white",
    chipColor: "text-white/65",
  },
  xbox: {
    tileClass: "bg-[#107c10]",
    short: "XBX",
    cardSurface: "bg-gradient-to-br from-[#148614] via-[#0f680f] to-[#0a4b0a] border-[#269d26]",
    accentGlow: "bg-[radial-gradient(circle_at_88%_14%,rgba(163,255,163,0.22),transparent_55%)]",
    titleColor: "text-white",
    ratePill: "bg-black/25 text-white",
    chipColor: "text-white/75",
  },
  amex: {
    tileClass: "bg-[#006fcf]",
    short: "AMX",
    cardSurface: "bg-gradient-to-br from-[#137bd8] via-[#0861b3] to-[#054887] border-[#3b96e8]",
    accentGlow: "bg-[radial-gradient(circle_at_88%_14%,rgba(255,255,255,0.24),transparent_55%)]",
    titleColor: "text-white",
    ratePill: "bg-black/20 text-white",
    chipColor: "text-white/75",
  },
  spotify: {
    logo: "/images/dashboard/brands/spotify.png",
    tileClass: "bg-[#1db954]/15",
    short: "SPT",
    cardSurface: "bg-gradient-to-br from-[#153020] via-[#0e2217] to-[#08150e] border-[#235237]",
    accentGlow: "bg-[radial-gradient(circle_at_88%_14%,rgba(29,185,84,0.28),transparent_55%)]",
    titleColor: "text-white",
    ratePill: "bg-white/14 text-white",
    chipColor: "text-white/65",
  },
};

export function BrandLogo({
  brandId,
  brandName,
  className,
}: {
  brandId: GiftCardBrandId;
  brandName: string;
  className?: string;
}) {
  const meta = brandMeta[brandId] ?? {
    tileClass: "bg-brand/10",
    short: brandName.slice(0, 3).toUpperCase(),
  };

  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center overflow-hidden rounded-xl border border-navy/10",
        meta.tileClass,
        className,
      )}
    >
      {meta.logo ? (
        <Image
          src={meta.logo}
          alt=""
          width={36}
          height={36}
          className="size-full object-contain p-1"
        />
      ) : (
        <span className="font-amount text-[11px] font-bold tracking-tight text-white">
          {meta.short}
        </span>
      )}
    </span>
  );
}

export function GiftCardTile({
  brandId,
  brandName,
  ratePerUsd,
  active,
  onSelect,
}: {
  brandId: GiftCardBrandId;
  brandName: string;
  ratePerUsd: string;
  active: boolean;
  onSelect: () => void;
}) {
  const theme = brandMeta[brandId];

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onSelect}
      className={cn(
        "group relative flex min-h-[84px] flex-col justify-between overflow-hidden rounded-2xl border p-2.5 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] sm:p-3",
        theme.cardSurface,
        active
          ? "ring-2 ring-brand ring-offset-2 ring-offset-canvas shadow-[0_10px_22px_rgba(47,47,228,0.22)]"
          : "shadow-xs hover:shadow-md",
      )}
    >
      {/* Subtle metallic foil sheen */}
      <span aria-hidden className={cn("pointer-events-none absolute inset-0", theme.accentGlow)} />

      {/* Top row: Brand mark + selection indicator / E-CODE tag */}
      <div className="relative flex w-full items-start justify-between gap-2">
        {theme.logo ? (
          <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-white/95 p-1 shadow-xs">
            <Image
              src={theme.logo}
              alt=""
              width={28}
              height={28}
              className="size-full object-contain"
            />
          </span>
        ) : (
          <span
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/10 font-amount text-[11px] font-bold tracking-tight",
              theme.titleColor,
            )}
          >
            {theme.short}
          </span>
        )}

        {active ? (
          <span className="grid size-5 place-items-center rounded-full bg-brand text-white shadow-xs">
            <Check className="size-3" strokeWidth={3} aria-hidden />
          </span>
        ) : (
          <svg
            width="20"
            height="14"
            viewBox="0 0 20 14"
            fill="none"
            aria-hidden
            className={cn("opacity-55", theme.chipColor)}
          >
            <rect x="0.75" y="0.75" width="18.5" height="12.5" rx="2.5" stroke="currentColor" strokeWidth="1.2" />
            <path d="M7 1V13M13 1V13M1 7H7M13 7H19" stroke="currentColor" strokeWidth="1" />
          </svg>
        )}
      </div>

      {/* Bottom row: Brand name + Rate pill */}
      <div className="relative mt-2 flex flex-col items-start gap-1 sm:mt-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-1.5">
        <span className={cn("w-full truncate text-[11px] font-bold leading-tight sm:w-auto sm:text-xs", theme.titleColor)}>
          {brandName}
        </span>
        <span
          className={cn(
            "shrink-0 rounded-full px-1.5 py-0.5 font-amount text-[11px] font-bold tabular-nums leading-none sm:px-2",
            theme.ratePill,
          )}
        >
          {formatNaira(ratePerUsd, { decimals: 0 })}/$1
        </span>
      </div>
    </button>
  );
}
