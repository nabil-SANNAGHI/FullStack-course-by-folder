import type { ReactNode } from "react";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "../../src/shop/session";

// The second layer (Section 3.8.8): Proxy already turned anonymous visitors away.
async function Gate() {
  if ((await getSession()) === null) redirect("/sign-in");
  return null;
}

export default function BackofficeLayout({ children }: { children: ReactNode }) {
  return (
    <div className="backoffice">
      <aside>Acme staff</aside>
      <Suspense fallback={null}>
        <Gate />
      </Suspense>
      {children}
    </div>
  );
}
