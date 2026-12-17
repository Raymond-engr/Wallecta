import type { Metadata, Viewport } from "next";
import { Sora } from "next/font/google";
import { Toaster } from "sonner";
import { themeInitScript } from "@/lib/theme";
import { StoreProvider } from "@/providers/store-provider";
import "./globals.css";

const sora = Sora({
  subsets: ["latin"],
  weight: ["200", "400", "600", "700", "800"],
  variable: "--font-sora",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    template: "%s | Wallecta",
    default: "Wallecta",
  },
  description:
    "Wallecta makes your digital value simple: gift cards, crypto and more in one wallet.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: the inline script below adds the `dark` class
    // to <html> before React hydrates.
    <html lang="en" className={sora.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <StoreProvider>
          {children}
          <Toaster position="top-center" richColors closeButton />
        </StoreProvider>
      </body>
    </html>
  );
}
