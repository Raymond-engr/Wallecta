import { cn } from "@/lib/utils";
import { breakdown, breakdownTotal } from "./data";
import { outlined } from "./styles";

const size = 160;
const stroke = 20;
const radius = (size - stroke) / 2;
const circumference = 2 * Math.PI * radius;
const gap = 1.5;
const total = breakdown.reduce((sum, b) => sum + b.percent, 0);

// The design runs Gift Card clockwise from 12 o'clock, then the legend backwards (Others, Withdrawal, ... Crypto).
const drawn = [breakdown[0], ...breakdown.slice(1).reverse()];
let start = 0;
const arcs = drawn.map((item) => {
  const length = (item.percent / total) * circumference;
  const arc = { item, dash: `${Math.max(length - gap, 0)} ${circumference}`, offset: -(start + gap / 2) };
  start += length;
  return arc;
});

/**
 * Figma 76:2646 (372x280). The ring is an SVG built from `breakdown` (the design draws it from 14 hand-placed
 * vectors); the legend is a list in the design's order.
 */
export function TransactionBreakdown() {
  return (
    <section aria-labelledby="transaction-breakdown" className={cn(outlined, "min-h-[280px] overflow-hidden px-3 pt-4")}>
      <h3 id="transaction-breakdown" className="text-base font-semibold leading-4 text-navy">
        Transaction Breakdown
      </h3>
      <div className="mt-[31px] flex flex-wrap items-start gap-x-[46px] gap-y-4 pl-3.5">
        <div className="relative mt-3 size-40 shrink-0">
          <svg viewBox={`0 0 ${size} ${size}`} aria-hidden className="size-full">
            {arcs.map(({ item, dash, offset }) => (
              <circle
                key={item.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                strokeWidth={stroke}
                strokeDasharray={dash}
                strokeDashoffset={offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
                className={item.stroke}
              />
            ))}
          </svg>
          <div className="absolute inset-0 grid place-content-center text-center">
            <p className="text-sm font-semibold leading-[14px] text-navy">{breakdownTotal}</p>
            <p className="mt-[3px] text-[8px] text-navy/50">Total</p>
          </div>
        </div>
        <ul className="flex flex-col gap-[22px]">
          {breakdown.map(({ label, percent, dot }) => (
            <li key={label} className="flex h-2.5 items-center text-[8px] text-navy">
              <span aria-hidden className={cn("mr-[7px] size-2.5 shrink-0 rounded-full", dot)} />
              <span className="w-[66px]">{label}</span>
              <span className="font-amount font-bold">{percent}%</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
