// file: examples/2.5/with-tenant.tsx
import { createContext, use, type ComponentType, type ReactNode } from "react";
import { renderToString } from "react-dom/server";

type Tenant = { readonly id: string; readonly currency: string };
const TenantContext = createContext<Tenant | null>(null);

function useTenant(): Tenant {
  const tenant = use(TenantContext);
  if (tenant === null) throw new Error("useTenant must be used inside a tenant provider");
  return tenant;
}

// The HOC: takes a component that needs `tenant` and returns one that does not.
function withTenant<P extends { tenant: Tenant }>(Component: ComponentType<P>) {
  function WithTenant(props: Omit<P, "tenant">) {
    const all = { ...props, tenant: useTenant() } as P; // injected last: it wins
    return <Component {...all} />;
  }
  return WithTenant;
}

type PriceProps = { tenant: Tenant; cents: number };
function Price({ tenant, cents }: PriceProps) {
  return <span>{`${tenant.id}: ${cents} ${tenant.currency} minor units`}</span>;
}
const TenantPrice = withTenant(Price); // at module level

// The hook version: the component asks for the tenant itself.
function HookPrice({ cents }: { cents: number }) {
  const tenant = useTenant();
  return <span>{`${tenant.id}: ${cents} ${tenant.currency} minor units`}</span>;
}

const us: Tenant = { id: "acme-us", currency: "USD" };
const jp: Tenant = { id: "acme-jp", currency: "JPY" };
const render = (node: ReactNode) =>
  renderToString(<TenantContext value={us}>{node}</TenantContext>);

console.log("hoc: ", render(<TenantPrice cents={1250} />));
console.log("hook:", render(<HookPrice cents={1250} />));

// A preview screen passes its own tenant inside a spread object. This compiles,
// and the HOC's injected tenant silently replaces it.
const preview = { cents: 1250, tenant: jp };
console.log("preview:", render(<TenantPrice {...preview} />));
