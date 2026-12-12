// file: examples/3.9/meta-app/variants/layout-hole.tsx
import { headers } from "next/headers";
import type { ReactNode } from "react";
import { Suspense } from "react";

async function Tenant() {
  const tenant = (await headers()).get("x-tenant-id") ?? "none";
  return <p>tenant: {tenant}</p>;
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Suspense fallback={<p>Tenant...</p>}>
          <Tenant />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
