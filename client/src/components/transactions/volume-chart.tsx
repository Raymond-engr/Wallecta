"use client";

import Image from "next/image";
import { useState } from "react";
import { Change } from "@/components/app/change";
import { formatNaira } from "@/lib/money";
import { card } from "@/lib/styles";
import { cn } from "@/lib/utils";
import { useGetWalletOverviewQuery } from "@/store/api/walletApi";

const yLabels = ["₦400k", "₦300k", "₦200k", "₦100k", "₦0"];
const xLabels = [
  { text: "Aug 22", left: 59 },
  { text: "Aug 24", left: 111 },
  { text: "Aug 26", left: 202 },
  { text: "Aug 28", left: 296 },
];

export function VolumeChart() {
  const [range, setRange] = useState<7 | 30>(30);
  const { data: overviewRes, isLoading } = useGetWalletOverviewQuery({ range });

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

      <div className="mt-4 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div
          role="img"
          aria-label={`Line chart of total volume for the last ${range} days, ending at ₦312,450`}
          className="relative mx-auto h-[208px] w-[372px]"
        >
          {yLabels.map((label, i) => (
            <p
              key={label}
              style={{ top: i * 42 }}
              className="absolute left-1 w-[46px] font-amount text-[11px] font-bold leading-[18px] text-navy/70"
            >
              {label}
            </p>
          ))}
          {[8, 51, 94, 137, 180].map((top) => (
            <span
              key={top}
              aria-hidden
              style={{ top }}
              className="absolute left-14 h-px w-[297px] bg-navy/10"
            />
          ))}
          {[57, 121, 217, 313].map((left) => (
            <span
              key={left}
              aria-hidden
              style={{ left }}
              className="absolute top-[7px] h-[173px] w-px bg-navy/10"
            />
          ))}
          <div
            aria-hidden
            className="absolute left-[58px] top-[5px] h-[175px] w-[295px] overflow-hidden"
          >
            <Image
              src="/images/transactions/insights-wave.svg"
              alt=""
              width={313}
              height={142}
              className="absolute left-[-9px] top-[32px] max-w-none"
            />
            <div className="absolute left-[212px] top-[25px] grid h-5 w-[66px] place-items-center rounded bg-brand font-amount text-[11px] font-semibold text-white shadow-[0_4px_4px_0_rgba(47,47,228,0.2)]">
              ₦312,450
            </div>
            <span className="absolute left-[250px] top-[44px] h-[8px] w-[10px] bg-brand [clip-path:polygon(0_0,100%_0,50%_100%)]" />
            <span className="absolute left-[250.4px] top-[58.4px] box-border size-[9.23px] rounded-full border-[1.23px] border-surface bg-brand" />
          </div>
          {xLabels.map(({ text, left }) => (
            <p
              key={text}
              aria-hidden
              style={{ left }}
              className="absolute top-[186px] w-[44px] text-[11px] text-navy/70"
            >
              {text}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
