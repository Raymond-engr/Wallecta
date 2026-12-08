import { Mail, MapPin, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import { panel } from "./styles";
import { VerifiedMark } from "./verified-mark";

// Sample values from the design; replace with the signed-in user.
// The design shows a different email and phone format in the Personal Information tab; confirm which is right.
const contact = [
  { icon: Mail, text: "vivian.verem@gmail.com" },
  { icon: Phone, text: "+234 906 523 9846" },
  { icon: MapPin, text: "Lagos, Nigeria" },
];

/** Figma 37:743 (1109x320). Stacks below xl; the status panel sits on the right from xl. */
export function ProfileSummary() {
  return (
    <section aria-labelledby="profile-name" className={cn(panel, "flex flex-col gap-8 p-6 sm:p-8 xl:min-h-[320px] xl:flex-row xl:items-center xl:justify-between xl:py-0 xl:pl-[32.5px] xl:pr-[39.5px]")}>
      <div className="flex flex-col items-start gap-8 sm:flex-row sm:items-center">
        <div aria-hidden className="grid size-[184px] shrink-0 place-items-center rounded-full bg-brand text-5xl font-bold leading-[48px] text-white">
          VV
        </div>
        <div className="flex flex-col gap-[25px]">
          <div className="flex flex-col gap-2">
            <h2 id="profile-name" className="text-[22px] font-semibold leading-[22px] text-navy">Vivian Verem</h2>
            <p className="flex items-center gap-2.5 text-base leading-4 text-success">
              Verified Account <VerifiedMark />
            </p>
          </div>
          <ul className="flex flex-col gap-[25px]">
            {contact.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-5 text-base leading-4 text-navy">
                <Icon className="size-6 shrink-0" strokeWidth={1.5} aria-hidden />
                <span className="break-all">{text}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded-xl bg-brand/[0.02] px-[23px] pb-5 pt-[17px] xl:h-[217px] xl:w-[290px] xl:shrink-0">
        <p className="text-base leading-4 text-navy/40">Account Status</p>
        <p className="mt-6 flex h-8 w-[148px] items-center gap-[17px] rounded-3xl bg-success/20 pl-[7px] text-[22px] font-semibold leading-[22px] text-success">
          <VerifiedMark /> Verified
        </p>
        <p className="mt-5 max-w-[202px] text-sm leading-[normal] text-navy/60">
          Your account is fully verified and ready to use.
        </p>
      </div>
    </section>
  );
}
