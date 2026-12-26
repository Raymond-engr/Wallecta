import { DM_Sans, Manrope, Space_Grotesk } from "next/font/google";
import { AppShell } from "@/components/app/app-shell";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-app-sans",
  display: "swap",
});
const manrope = Manrope({ subsets: ["latin"], weight: "500", variable: "--font-manrope" });
const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-space-grotesk" });

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={`${dmSans.variable} ${manrope.variable} ${grotesk.variable} font-sans`}>
      <AppShell>{children}</AppShell>
    </div>
  );
}
