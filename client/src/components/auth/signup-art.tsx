import Image from "next/image";

/**
 * Signup brand-panel artwork: coin, cube, card, shield and second coin,
 * exported from Figma as ONE transparent PNG at the panel's 686x976 size,
 * so every piece keeps its exact position and stacking. Sits on top of the
 * shared pattern from AuthShowcase. See public/images/ASSETS.md.
 */
export function SignupArt() {
  return (
    <Image
      src="/images/auth/signup-art.png"
      alt=""
      fill
      sizes="(min-width: 1440px) 686px, 48vw"
      className="object-cover object-center"
    />
  );
}
