// file: acme-orders/web/test/tenant.tsx
import type { ReactNode } from "react";
import { TenantProvider } from "../src/tenant/TenantContext.tsx";
import type { Tenant } from "../src/tenant/TenantContext.tsx";

// The tenant most tests use: US dollars, US number format.
export const testTenant: Tenant = { id: "t-1", currency: "USD", locale: "en-US" };

// Wraps UI in a provider, as App does; pass another tenant to test that one.
export function withTenant(ui: ReactNode, tenant: Tenant = testTenant): ReactNode {
  return <TenantProvider tenant={tenant}>{ui}</TenantProvider>;
}
