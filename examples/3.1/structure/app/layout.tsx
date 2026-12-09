import type { ReactNode } from "react";
import Link from "next/link";
import "./globals.css";

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header data-layout="root">
          <Link href="/">Acme</Link> | <Link href="/catalog">Catalog</Link> |{" "}
          <Link href="/about">About</Link>
        </header>
        {children}
      </body>
    </html>
  );
}
