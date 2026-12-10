import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { cookies } from "next/headers";

async function getTenant(): Promise<string> {
  "use cache: private";
  cacheLife("minutes");
  const jar = await cookies();
  return jar.get("tenant")?.value ?? "none";
}

async function Tenant() {
  return <p data-tenant={await getTenant()}>Tenant {await getTenant()}</p>;
}

export default function Page() {
  return (
    <Suspense fallback={<p>loading</p>}>
      <Tenant />
    </Suspense>
  );
}
