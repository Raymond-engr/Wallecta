import Image from "next/image";

const features = [
  { icon: "flash", lines: ["Fast", "Transactions"] },
  { icon: "trophy", lines: ["Competitive", "Rates"] },
  { icon: "security-validation", lines: ["Bank Level", "Security"] },
  { icon: "headset", lines: ["24/7", "Support"] },
] as const;

/**
 * Figma 18:934, 18:937, 18:944, 18:949. Four 64px brand circles (24px icon) with 13px SemiBold labels,
 * 184px apart. Two columns below 1440px so the row never runs into the phone.
 */
export function HeroFeatures() {
  return (
    <ul className="mt-12 grid max-w-[28rem] grid-cols-2 gap-x-4 gap-y-6 lg:mt-[116px] lg:ml-2 min-[1440px]:max-w-none min-[1440px]:grid-cols-[repeat(4,184px)] min-[1440px]:gap-x-0">
      {features.map((feature) => (
        <li key={feature.icon} className="flex items-center gap-3">
          <span className="grid size-16 shrink-0 place-content-center rounded-full bg-brand drop-shadow-[10px_10px_2.5px_rgba(0,0,0,0.05)]">
            <Image
              src={`/images/landing/icons/${feature.icon}.svg`}
              alt=""
              width={24}
              height={24}
            />
          </span>
          <span className="text-[13px] leading-[normal] font-semibold">
            {feature.lines[0]}
            <br />
            {feature.lines[1]}
          </span>
        </li>
      ))}
    </ul>
  );
}
