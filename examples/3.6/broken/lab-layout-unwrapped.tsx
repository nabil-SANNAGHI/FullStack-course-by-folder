// file: examples/3.6/broken/lab-layout-unwrapped.tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { TenantBadge } from "../src/ui/TenantBadge";
import "./globals.css";

export const metadata: Metadata = {
  title: "Acme Orders",
  description: "Order from Acme",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  const tenant = (await cookies()).get("tenant")?.value ?? "public";
  return (
    <html lang="en">
      <body>
        <TenantBadge tenant={tenant} />
        {children}
      </body>
    </html>
  );
}
