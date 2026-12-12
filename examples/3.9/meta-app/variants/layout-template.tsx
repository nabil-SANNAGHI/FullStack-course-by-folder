// file: examples/3.9/meta-app/variants/layout-template.tsx
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: { default: "Acme Orders", template: "%s | Acme Orders" },
  description: "Order from Acme",
  openGraph: { title: "Acme Orders", siteName: "Acme Orders" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
