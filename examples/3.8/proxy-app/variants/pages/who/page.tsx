// file: examples/3.8/proxy-app/variants/pages/who/page.tsx
import { Suspense } from "react";
import { cookies, headers } from "next/headers";

async function Who() {
  const tenant = (await headers()).get("x-tenant-id") ?? "none";
  const seen = (await cookies()).get("seen")?.value ?? "none";
  return <p>{`tenant=${tenant} seen=${seen}`}</p>;
}

export default function WhoPage() {
  return (
    <Suspense fallback={<p>loading</p>}>
      <Who />
    </Suspense>
  );
}
