import { AuthShowcase } from "@/components/auth/auth-showcase";

/**
 * Two-column auth layout shared by login, signup, forgot-password, etc.
 * Left: the page's form. Right (lg+): the Wallecta brand panel, whose
 * artwork each page supplies through `art`.
 * Figma frame: 1440x1024 with a 24px gutter around the panel.
 */
export function AuthShell({
  children,
  art,
}: {
  children: React.ReactNode;
  art?: React.ReactNode;
}) {
  const year = new Date().getFullYear();

  return (
    <div className="min-h-dvh lg:flex lg:pr-6">
      <div className="flex min-h-dvh flex-1 flex-col items-center px-6 pt-10 pb-[25px] sm:px-10 lg:pt-[111px] xl:pr-0 xl:pl-[102px]">
        <main id="main" className="w-full max-w-[492px]">
          {children}
        </main>
        <footer className="mt-auto pt-[72px]">
          {/* Figma 46:2072: the copyright line sits 18px left of the form's centre (x=283, 230 wide) in both frames. */}
          <p className="text-center text-[13px]/[13px] font-extralight text-foreground xl:-translate-x-[18px]">
            {year} Wallecta, All Rights Reserved.
          </p>
        </footer>
      </div>
      <AuthShowcase>{art}</AuthShowcase>
    </div>
  );
}
