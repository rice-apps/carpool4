import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Schibsted_Grotesk } from "next/font/google";
import { AppShell } from "@/components/AppShell";
import { Providers } from "./providers";
import "./globals.css";

/* The one typeface. See DESIGN.md for why this one. */
const sans = Schibsted_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans-face",
  display: "swap",
});

// oxlint-disable-next-line react/only-export-components -- Next.js expects metadata beside the layout.
export const metadata: Metadata = {
  title: "Rice Carpool",
  description: "Find a seat or share a ride with a fellow Rice student.",
};

// oxlint-disable-next-line react/only-export-components -- Next.js expects viewport beside the layout.
export const viewport: Viewport = {
  themeColor: "#f8f8f5",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={sans.variable}>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
