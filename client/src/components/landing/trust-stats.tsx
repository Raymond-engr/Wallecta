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
 * item with a 23px gap from lg. Below lg they are one row of four with the figure and label
 * centred under the icon, as in the mobile frame (65:470 to 65:485), at readable sizes. The figure is brand
 * blue in both frames (on the dark page it is low contrast, as designed: see the handoff).
 */
export function TrustStats() {
  return (
    <ul className="mt-5 grid w-full grid-cols-4 gap-x-2 text-center sm:mt-8 sm:gap-x-4 lg:mx-auto lg:mt-[52px] lg:flex lg:w-fit lg:gap-x-[23px] lg:text-left">
      {stats.map((stat) => (
        <li key={stat.label} className="flex flex-col items-center gap-2 lg:w-[180px] lg:flex-row lg:items-start lg:gap-3">
          <span className="grid size-10 shrink-0 place-content-center rounded-full bg-brand drop-shadow-[10px_10px_2.5px_rgba(0,0,0,0.05)] sm:size-14 lg:size-16">
            <Image src={stat.icon} alt="" width={24} height={24} className="size-4 sm:size-5 lg:size-6" />
          </span>
          <div className="flex min-w-0 flex-col gap-1 lg:gap-2 lg:whitespace-nowrap">
            <p className="text-[22px] leading-7 font-semibold text-brand lg:text-[28px]">{stat.value}</p>
            <p className="text-xs leading-4 font-semibold text-heading lg:text-sm lg:leading-[14px] dark:text-eyebrow lg:dark:text-section-accent">
              {stat.label}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}
