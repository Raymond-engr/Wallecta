import { ArrowRight } from "lucide-react";
import Image from "next/image";

/**
 * Figma 76:2690 to 76:2698 (372x179). The lavender box, its text and the shield are 80% opaque; the circle
 * and the button above them are not. The shield is the same image as the gift-cards security card, and the
 * design clips it at the right and bottom edges.
 */
export function SecurityReminder() {
  return (
    <section aria-labelledby="security-reminder" className="relative mt-[21px] min-h-[179px] overflow-hidden rounded-lg px-[23px] pt-[22px]">
      <div aria-hidden className="absolute inset-0 rounded-lg border-[0.5px] border-navy/20 bg-lavender opacity-80" />
      <Image
        src="/images/gift-cards/security.png"
        alt=""
        width={195}
        height={146}
        className="absolute right-[-15.5px] top-[46.5px] max-w-none object-cover opacity-80"
      />
      <div className="relative flex items-start gap-3">
        <span aria-hidden className="size-14 shrink-0 rounded-full bg-brand" />
        <div className="pt-[1.5px] opacity-80">
          <h3 id="security-reminder" className="text-base font-semibold leading-4 text-black">
            Stay safe, Stay Secure
          </h3>
          <p className="mt-[7px] text-[10px] font-semibold leading-[10px] text-black">
            Enable 2FA and keep your account
            <br />
            protected at all times.
          </p>
        </div>
      </div>
      <button
        type="button"
        className="relative mt-3 flex h-[38px] w-[127px] items-center justify-center gap-[5px] rounded-xl bg-brand text-[10px] font-semibold leading-[10px] text-white hover:bg-brand-hover"
      >
        Enable 2FA <ArrowRight className="size-4" aria-hidden />
      </button>
    </section>
  );
}
