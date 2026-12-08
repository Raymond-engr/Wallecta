import { Manrope, Space_Grotesk } from "next/font/google";
import { AppShell } from "@/components/app/app-shell";

const manrope = Manrope({ subsets: ["latin"], weight: "500", variable: "--font-manrope" });
const grotesk = Space_Grotesk({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-space-grotesk" });

export default function AppLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className={`${manrope.variable} ${grotesk.variable}`}>
      <AppShell>{children}</AppShell>
    </div>
  );
}
