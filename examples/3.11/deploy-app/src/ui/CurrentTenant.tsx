import { cookies } from "next/headers";
import { TenantBadge } from "./TenantBadge";

// The request-time read lives here, so the root layout itself stays static.
export async function CurrentTenant() {
  const tenant = (await cookies()).get("tenant")?.value ?? "public";
  return <TenantBadge tenant={tenant} />;
}
