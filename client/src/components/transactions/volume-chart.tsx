import Image from "next/image";
import { cn } from "@/lib/utils";
import { outlined } from "./styles";

const yLabels = ["₦400k", "₦300k", "₦200k", "₦100k", "₦0"];
const xLabels = [
  { text: "Aug 22", left: 59 },
  { text: "Aug 24", left: 111 },
  { text: "Aug 26", left: 202 },
  { text: "Aug 28", left: 296 },
];

/**
 * Figma 76:2622 (372x280). The plot is a fixed 372x204 drawing (labels, grid, wave, tooltip) placed with
 * absolute offsets taken from the frame, because it is chart art; it scrolls sideways inside the card
 * when the card is narrower than 372px. The wave is the exported "Vector 37" (see ASSETS.md).
 */
export function VolumeChart() {
  return (
    <section
      aria-labelledby="volume-chart"
      className={cn(outlined, "overflow-hidden shadow-[10px_10px_5px_0_rgba(0,0,0,0.1)]")}
    >
      <div className="flex min-h-[60px] justify-between gap-2 pl-3 pr-6 pt-[17px]">
        <div>
          <h3 id="volume-chart" className="text-[10px] font-normal leading-[17px] text-navy">
            Total Volume
          </h3>
          {/* The design shows a dollar sign here, while every other amount is in naira. Copied as designed. */}
          <p className="mt-0.5 font-amount text-2xl font-bold leading-[22px] text-black">$2,450,320.00</p>
        </div>
        <div className="text-right">
          <p className="text-xs leading-[18px] text-success">12.5%</p>
          <p className="mt-[9px] text-[10px] text-navy/50">vs. previous 30 Days</p>
        </div>
      </div>
      <div className="mt-4 overflow-x-auto">
        <div
          role="img"
          aria-label="Line chart of total volume for the last 30 days, ending at ₦312,450 on Aug 28"
          className="relative mx-auto h-[204px] w-[372px]"
        >
          {yLabels.map((label, i) => (
            <p
              key={label}
              style={{ top: i * 42 }}
              className="absolute left-[11px] w-[43px] font-amount text-[10px] font-bold leading-[18px] text-navy/60"
            >
              {label}
            </p>
          ))}
          {[8, 51, 94, 137, 180].map((top) => (
            <span key={top} aria-hidden style={{ top }} className="absolute left-14 h-px w-[297px] bg-navy/5" />
          ))}
          {[57, 121, 217, 313].map((left) => (
            <span key={left} aria-hidden style={{ left }} className="absolute top-[7px] h-[173px] w-px bg-navy/5" />
          ))}
          <div aria-hidden className="absolute left-[58px] top-[5px] h-[175px] w-[295px] overflow-hidden">
            <Image
              src="/images/transactions/insights-wave.svg"
              alt=""
              width={313}
              height={142}
              className="absolute left-[-9px] top-[32px] max-w-none"
            />
            <div className="absolute left-[217px] top-[29px] grid h-4 w-[57px] place-items-center rounded bg-brand font-amount text-[8px] font-medium text-white shadow-[0_4px_4px_0_rgba(47,47,228,0.2)]">
              ₦312,450
            </div>
            <span className="absolute left-[250px] top-[42px] h-[9px] w-[10.4px] bg-brand [clip-path:polygon(0_0,100%_0,50%_100%)]" />
            <span className="absolute left-[250.4px] top-[58.4px] box-border size-[9.23px] rounded-full border-[1.23px] border-surface bg-brand" />
          </div>
          {xLabels.map(({ text, left }) => (
            <p key={text} aria-hidden style={{ left }} className="absolute top-[186px] w-[39px] text-[8px] text-navy/50">
              {text}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}
