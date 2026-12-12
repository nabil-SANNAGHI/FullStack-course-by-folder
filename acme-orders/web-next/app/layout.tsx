import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { CurrentTenant } from "../src/ui/CurrentTenant";
import { Skeleton } from "../src/ui/Skeleton";
import { SITE_URL } from "../src/seo/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Acme Orders", template: "%s | Acme Orders" },
  description: "Order from Acme",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Suspense fallback={<Skeleton label="Tenant..." />}>
          <CurrentTenant />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
