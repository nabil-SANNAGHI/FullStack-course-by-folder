// file: examples/3.9/i18n-app/variants/layout-cookies.tsx
import type { ReactNode } from "react";
import { cookies } from "next/headers";

export async function generateStaticParams() {
  return [{ lang: "en" }, { lang: "ja" }];
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = (await cookies()).get("locale")?.value ?? "en";
  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
