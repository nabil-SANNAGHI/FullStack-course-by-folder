// file: examples/3.9/font-app/variants/layout-local.tsx
import type { ReactNode } from "react";
import localFont from "next/font/local";

const inter = localFont({
  src: "../src/fonts/Inter-latin.woff2",
  weight: "100 900",
  display: "swap",
});

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.className}>
      <body>{children}</body>
    </html>
  );
}
