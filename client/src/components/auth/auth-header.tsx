import Image from "next/image";
import Link from "next/link";

/** Wallecta logo (links home) + page title. Shared by every auth page. */
export function AuthHeader({ title }: { title: string }) {
  return (
    <header className="flex flex-col items-center">
      <Link href="/" aria-label="Wallecta home">
        <Image
          src="/images/brand/wallecta-logo.svg"
          alt="Wallecta"
          width={121}
          height={42}
          preload
        />
      </Link>
      <h1 className="mt-16 text-center text-[28px]/9 font-semibold text-foreground sm:text-4xl/9">
        {title}
      </h1>
    </header>
  );
}
