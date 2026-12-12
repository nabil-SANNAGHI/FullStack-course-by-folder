// file: examples/3.8/proxy-app/variants/pages/gated/layout.tsx
import { Suspense } from "react";
import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { sessionFromToken } from "@/src/auth/session.ts";

async function Gate() {
  const token = (await cookies()).get("session")?.value;
  if (sessionFromToken(token) === null) redirect("/sign-in");
  return null;
}

export default function BackofficeLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <Gate />
      </Suspense>
      {children}
    </>
  );
}
