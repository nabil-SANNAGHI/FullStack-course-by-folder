// file: examples/2.5/tenant-provider.tsx
import { createContext, use, type ReactNode } from "react";
import { renderToString } from "react-dom/server";

type Tenant = { readonly id: string; readonly currency: string; readonly locale: string };

// Not exported: other files read the tenant only through useTenant().
const TenantContext = createContext<Tenant | null>(null);

function TenantProvider({ tenant, children }: { tenant: Tenant; children: ReactNode }) {
  return <TenantContext value={tenant}>{children}</TenantContext>;
}

function useTenant(): Tenant {
  const tenant = use(TenantContext);
  if (tenant === null) throw new Error("useTenant must be used inside <TenantProvider>");
  return tenant; // narrowed from Tenant | null to Tenant
}

function TenantBadge() {
  const { id, currency, locale } = useTenant(); // no null check needed here
  return <p>{`${id}: ${currency}, ${locale}`}</p>;
}

const tenant: Tenant = { id: "acme-jp", currency: "JPY", locale: "ja-JP" };
const inside = <TenantProvider tenant={tenant}><TenantBadge /></TenantProvider>;
console.log(renderToString(inside));

try {
  console.log(renderToString(<TenantBadge />)); // the reader outside the provider
} catch (error) {
  console.log("thrown:", error instanceof Error ? error.message : error);
}
