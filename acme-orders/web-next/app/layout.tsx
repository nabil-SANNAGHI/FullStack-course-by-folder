import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Acme Orders",
  description: "Order from Acme",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link href="/">Acme Orders</Link>
          <Link href="/catalog">Catalog</Link>
        </header>
        {children}
      </body>
    </html>
  );
}
