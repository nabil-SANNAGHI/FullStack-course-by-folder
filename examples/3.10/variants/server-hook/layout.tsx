// file: examples/3.10/variants/server-hook/layout.tsx
import type { Metadata } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { CurrentTenant } from "../src/ui/CurrentTenant";
import { useReportWebVitals } from "next/web-vitals";
import { Skeleton } from "../src/ui/Skeleton";
import { SITE_URL } from "../src/seo/site";
import "./globals.css";

const inter = localFont({
  src: "../src/fonts/Inter-latin.woff2",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Acme Orders", template: "%s | Acme Orders" },
  description: "Order from Acme",
};

const report = (): void => {};

export default function RootLayout({ children }: { children: ReactNode }) {
  useReportWebVitals(report);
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
