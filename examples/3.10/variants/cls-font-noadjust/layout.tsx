import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { CurrentTenant } from "../src/ui/CurrentTenant";
import { Skeleton } from "../src/ui/Skeleton";
import { SITE_URL } from "../src/seo/site";
import "./globals.css";

const inter = localFont({
  src: "../src/fonts/Inter-latin.woff2",
  weight: "100 900",
  display: "swap",
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Acme Orders", template: "%s | Acme Orders" },
  description: "Order from Acme",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.className}>
      <body>
        <Suspense fallback={<Skeleton label="Tenant..." />}>
          <CurrentTenant />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
