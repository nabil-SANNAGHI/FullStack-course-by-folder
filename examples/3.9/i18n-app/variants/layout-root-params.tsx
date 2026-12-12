// file: examples/3.9/i18n-app/variants/layout-root-params.tsx
import type { ReactNode } from "react";
import { lang } from "next/root-params";

export async function generateStaticParams() {
  return [{ lang: "en" }, { lang: "ja" }];
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={await lang()}>
      <body>{children}</body>
    </html>
  );
}
