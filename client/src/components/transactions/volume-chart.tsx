"use client";

import { useState } from "react";
import { Change } from "@/components/app/change";
import { ErrorFallback } from "@/components/app/state-notice";
import { formatNaira } from "@/lib/money";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetWalletOverviewQuery } from "@/store/api/walletApi";

const yLabels = ["₦400k", "₦300k", "₦200k", "₦100k", "₦0"];
const xTicks = [0, 32, 58, 86];
const xLabels = [
  { text: "Aug 22", at: xTicks[0], align: "start" },
  { text: "Aug 24", at: xTicks[1], align: "center" },
  { text: "Aug 26", at: xTicks[2], align: "center" },
  { text: "Aug 28", at: xTicks[3], align: "center" },
] as const;

export function VolumeChart() {
  const [range, setRange] = useState<7 | 30>(30);
  const { data: overviewRes, isLoading, isError, refetch } = useGetWalletOverviewQuery({ range });

  const deposits = Number(overviewRes?.data.deposits ?? 0);
  const withdrawals = Number(overviewRes?.data.withdrawals ?? 0);
  const totalVolume = (deposits + withdrawals).toFixed(2);
  const changeRaw = overviewRes?.data.depositsChangePercent ?? "20%";
  const changeValue = Number.parseFloat(changeRaw.replace(/[^0-9.-]/g, "")) || 20;

  return (
    <section aria-labelledby="volume-chart-heading" className={cn(card, "overflow-hidden p-4 sm:p-5")}>
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id="volume-chart-heading" className="text-xs font-semibold text-navy/70">
            Total Volume
          </h2>
          {isLoading && !overviewRes ? (
            <div className="mt-1.5 h-7 w-36 animate-pulse rounded-lg bg-surface" />
          ) : isError && !overviewRes ? (
            <p className="mt-1 text-xs font-semibold text-danger-strong">Volume unavailable</p>
          ) : (
            <p className="mt-0.5 font-amount text-2xl font-bold leading-tight tabular-nums text-navy">
              {formatNaira(totalVolume)}
            </p>
          )}
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div
            role="group"
            aria-label="Volume period"
            className="inline-flex rounded-lg bg-surface p-0.5"
          >
            {([7, 30] as const).map((days) => (
              <button
                key={days}
                type="button"
                aria-pressed={range === days}
                onClick={() => setRange(days)}
                className={cn(
                  "rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors",
                  range === days
                    ? "bg-canvas text-navy shadow-2xs"
                    : "text-navy/65 hover:text-navy",
                )}
              >
                {days}d
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-navy/70">
            <Change value={changeValue} className="text-xs font-bold text-success-strong" />
            <span>vs. previous {range} Days</span>
          </div>
        </div>
      </div>

      {isError && !overviewRes ? (
        <ErrorFallback
          className="mt-4"
          title="Unable to load volume data"
          onRetry={() => refetch()}
        />
      ) : (
      <div
        role="img"
        aria-label={`Line chart of total volume for the last ${range} days, ending at ${formatNaira(totalVolume)}`}
        className="relative mt-4 h-[232px] w-full sm:h-[256px]"
      >
        <div className="absolute bottom-6 left-11 right-1 top-2">
          {yLabels.map((label, index) => (
            <p
              key={label}
              style={{ top: `${(index / (yLabels.length - 1)) * 100}%` }}
              className="absolute right-full mr-2 w-9 -translate-y-1/2 text-right font-amount text-[11px] font-bold leading-none text-navy/70"
            >
              {label}
            </p>
          ))}

          {yLabels.map((label, index) => (
            <span
              key={label}
              aria-hidden
              style={{ top: `${(index / (yLabels.length - 1)) * 100}%` }}
              className="absolute left-0 right-0 h-px bg-navy/10"
            />
          ))}

          {xTicks.map((tick) => (
            <span
              key={tick}
              aria-hidden
              style={{ left: `${tick}%` }}
              className="absolute bottom-0 top-0 w-px bg-navy/10"
            />
          ))}

          <div className="absolute inset-0 overflow-hidden" aria-hidden>
            <svg
              viewBox="0 0 313 142"
              preserveAspectRatio="none"
              className="h-full w-full overflow-visible"
            >
              <defs>
                <linearGradient
                  id="volume-fill"
                  x1="156.5"
                  y1="1"
                  x2="156.5"
                  y2="141"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="var(--brand)" />
                  <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
                </linearGradient>
                <linearGradient
                  id="volume-stroke"
                  x1="156.5"
                  y1="1"
                  x2="156.5"
                  y2="141"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop offset="0.40167" stopColor="var(--brand)" />
                  <stop offset="1" stopColor="var(--brand)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M65.3448 100.114C43.8899 115.941 1 126.042 1 126.042V141H312V27.317C312 27.317 309.718 4.64581 298.059 1.38936C282.706 -2.89844 291.055 29.5616 275.538 33.3004C262.061 36.5474 256.199 20.7253 242.293 21.3337C213.078 22.6119 235.075 81.7223 205.831 82.1641C181.845 82.5264 185.842 42.8986 161.862 42.2753C129.464 41.4332 158.105 118.645 126.472 112.081C105.787 107.788 114.273 69.8634 93.2276 72.1919C77.3372 73.95 77.8816 90.866 65.3448 100.114Z"
                fill="url(#volume-fill)"
                stroke="url(#volume-stroke)"
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>

          <div className="absolute left-[82.7%] top-[18.3%] -translate-x-1/2 -translate-y-1/2">
            <span className="block size-[9px] rounded-full border-[1.23px] border-surface bg-brand" />
            <div className="absolute bottom-full left-1/2 mb-[11px] flex -translate-x-1/2 flex-col items-center">
              <span className="grid h-5 min-w-[66px] place-items-center whitespace-nowrap rounded bg-brand px-2 font-amount text-[11px] font-semibold leading-none text-white shadow-[0_4px_4px_0_rgba(47,47,228,0.2)]">
                ₦312,450
              </span>
              <span className="block h-2 w-[10px] bg-brand [clip-path:polygon(0_0,100%_0,50%_100%)]" />
            </div>
          </div>

          {xLabels.map(({ text, at, align }) => (
            <p
              key={text}
              style={{ left: `${at}%` }}
              className={cn(
                "absolute top-full mt-2 whitespace-nowrap text-[11px] leading-none text-navy/70",
                align === "center" && "-translate-x-1/2",
              )}
            >
              {text}
            </p>
          ))}
        </div>
      </div>
      )}
    </section>
  );
}
