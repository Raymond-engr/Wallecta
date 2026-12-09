import Image from "next/image";

/** Figma 54:5333 / 54:5341 / 54:5349 / 54:5359 (dark), 54:5420 / 54:5428 / 54:5436 / 54:5446 (light). */
const stats = [
  { value: "1M+", label: "Active users", icon: "/images/landing/how-it-works/user.svg" },
  { value: "5M+", label: "Transactions", icon: "/images/landing/how-it-works/transfer.svg" },
  { value: "100+", label: "Countries", icon: "/images/landing/testimonials/icons/globe.svg" },
  { value: "24/7", label: "Customer Support", icon: "/images/landing/testimonials/icons/chat.svg" },
] as const;

/**
 * Four figures with a round brand icon (Figma 54:5332 / 54:5419, 789 x 64 at 1440). 180px per
 * item with a 23px gap from lg; two columns from sm; one column below it. The figure is brand
 * blue in both frames (on the dark page it is low contrast, as designed: see the handoff).
 */
export function TrustStats() {
  return (
    <ul className="mx-auto mt-10 grid w-fit grid-cols-1 gap-6 text-left sm:grid-cols-2 sm:gap-x-10 lg:mt-[52px] lg:flex lg:gap-x-[23px]">
      {stats.map((stat) => (
        <li key={stat.label} className="flex items-start gap-3 lg:w-[180px]">
          <span className="grid size-16 shrink-0 place-content-center rounded-full bg-brand drop-shadow-[10px_10px_2.5px_rgba(0,0,0,0.05)]">
            <Image src={stat.icon} alt="" width={24} height={24} />
          </span>
          <div className="flex min-w-0 flex-col gap-2 whitespace-nowrap">
            <p className="text-[28px] leading-7 font-semibold text-brand">{stat.value}</p>
            <p className="text-sm leading-[14px] font-semibold text-heading dark:text-section-accent">
              {stat.label}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
