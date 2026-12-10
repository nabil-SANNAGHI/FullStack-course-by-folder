import { cookies } from "next/headers";
import { TenantLabel } from "./TenantLabel";

export default async function TenantPage() {
  const tenant = (await cookies()).get("tenant")?.value ?? "public";
  return (
    <main>
      <h1>Tenant</h1>
      <TenantLabel tenant={tenant} />
    </main>
  );
}
