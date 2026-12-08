import Image from "next/image";
import { cq } from "@/components/auth/auth-showcase";

/** Login brand-panel artwork. Stacking order matches Figma: coin, coin, phone (top). */
export function LoginArt() {
  return (
    <>
      <div
        className="absolute"
        style={{ left: cq(-18), top: cq(278), width: cq(298) }}
      >
        <Image
          src="/images/auth/coin-left.png"
          alt=""
          width={298}
          height={298}
          sizes="(min-width: 1440px) 298px, 21vw"
          className="h-auto w-full"
        />
      </div>

      <div
        className="absolute"
        style={{ left: cq(409), top: cq(599), width: cq(356) }}
      >
        <Image
          src="/images/auth/coin-right.png"
          alt=""
          width={356}
          height={356}
          sizes="(min-width: 1440px) 356px, 25vw"
          className="h-auto w-full"
        />
      </div>

      <div
        className="absolute"
        style={{ left: cq(-501), top: cq(254), width: cq(1690.667) }}
      >
        <Image
          src="/images/auth/phone.png"
          alt=""
          width={1691}
          height={1268}
          sizes="(min-width: 1440px) 1691px, 117vw"
          className="h-auto w-full max-w-none"
        />
      </div>
    </>
  );
}
