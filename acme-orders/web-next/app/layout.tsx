import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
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
        <header className="site-header">
          <Link href="/">Acme Orders</Link>
          <Link href="/catalog">Catalog</Link>
          <Link href="/cart">Cart</Link>
          <TenantBadge tenant={tenant} />
        </header>
        {children}
      </body>
    </html>
  );
}
