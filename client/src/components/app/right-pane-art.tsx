import Image from "next/image";

/**
 * Decorative 3D card & security art placed in the desktop (xl+) right-column
 * whitespace below recent transactions/purchases, reusing the existing transparent
 * asset from public/images/auth/signup-cards.png.
 */
export function RightPaneArt() {
  return (
    <div className="hidden xl:flex xl:items-center xl:justify-center xl:pt-2" aria-hidden>
      <Image
        src="/images/auth/signup-cards.png"
        alt=""
        width={1200}
        height={1024}
        className="h-auto w-full max-w-[290px] select-none object-contain"
      />
    </div>
  );
}
