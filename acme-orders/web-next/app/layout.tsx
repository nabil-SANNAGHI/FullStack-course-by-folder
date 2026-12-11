import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { CurrentTenant } from "../src/ui/CurrentTenant";
import { Skeleton } from "../src/ui/Skeleton";
import "./globals.css";

export const metadata: Metadata = {
  title: "Acme Orders",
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
