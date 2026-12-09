import Image from "next/image";
import { cq } from "@/components/auth/auth-showcase";

/**
 * Signup brand-panel artwork (Figma 46:4084). Positions are px on the 686px-wide
 * panel, scaled with it. Stacking matches Figma: coin, coin, then the card /
 * cube / shield image on top. The two coins are the same files the login
 * panel and the landing hero use.
 */
export function SignupArt() {
  return (
    <>
      <div
        className="absolute"
        style={{ left: cq(-256), top: cq(92), width: cq(752) }}
      >
        <Image
          src="/images/auth/coin-left.png"
          alt=""
          width={1024}
          height={1024}
          sizes="(min-width: 1440px) 752px, 52vw"
          className="h-auto w-full"
        />
      </div>

      <div
        className="absolute"
        style={{ left: cq(216), top: cq(500), width: cq(773) }}
      >
        <Image
          src="/images/auth/coin-right.png"
          alt=""
          width={1024}
          height={1024}
          sizes="(min-width: 1440px) 773px, 54vw"
          className="h-auto w-full"
        />
      </div>

      {/* "image 21": its drop shadow is a layer effect in Figma (13.83 / 27.65, blur 13.83, black 5%). */}
      <div
        className="absolute"
        style={{
          left: cq(288),
          top: cq(-10),
          width: cq(649.89),
          filter: `drop-shadow(${cq(13.827)} ${cq(27.655)} ${cq(13.827)} rgba(0, 0, 0, 0.05))`,
        }}
      >
        <Image
          src="/images/auth/signup-cards.png"
          alt=""
          width={1134}
          height={944}
          sizes="(min-width: 1440px) 650px, 46vw"
          className="h-auto w-full"
        />
      </div>
    </>
  );
}
