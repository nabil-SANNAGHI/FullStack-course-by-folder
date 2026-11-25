// file: acme-orders/web/src/App.tsx
import { useState } from "react";
import { Cart } from "./cart/Cart.tsx";
import { CartBadge } from "./cart/CartBadge.tsx";
import { OrderHistory } from "./orders/OrderHistory.tsx";
import { CartStoreProvider } from "./store/CartStoreProvider.tsx";
import { TenantProvider } from "./tenant/TenantContext.tsx";
import type { Tenant } from "./tenant/TenantContext.tsx";

// Module-level constants: the same objects on every render, so the provider's value
// changes only when another tenant is selected (Section 2.5.4).
const tenants: readonly Tenant[] = [
  { id: "acme-demo", currency: "USD", locale: "en-US" },
  { id: "acme-jp", currency: "JPY", locale: "ja-JP" },
  { id: "acme-bulk", currency: "USD", locale: "en-US" }, // 5,000 orders (Section 2.10.8)
];

function tenantById(id: string): Tenant {
  const tenant = tenants.find((candidate) => candidate.id === id);
  if (tenant === undefined) throw new Error(`unknown tenant "${id}"`); // never a default
  return tenant;
}

export function App() {
  const [tenantId, setTenantId] = useState("acme-demo");
  const tenant = tenantById(tenantId);
  return (
    <TenantProvider tenant={tenant}>
      {/* key: another tenant gets a fresh store and fresh components below it, so
          no render ever shows the previous tenant's cart (Section 2.2.5) */}
      <CartStoreProvider key={tenant.id} tenantId={tenant.id}>
        <header>
          <h1>Acme Orders</h1>
          <label>
            Tenant{" "}
            <select
              value={tenantId}
              onChange={(event) => setTenantId(event.target.value)}
            >
              {tenants.map(({ id }) => (
                <option key={id} value={id}>{id}</option>
              ))}
            </select>
          </label>
          <CartBadge />
        </header>
        <main>
          <Cart taxRateBps={825} />
          <OrderHistory />
        </main>
      </CartStoreProvider>
    </TenantProvider>
  );
}
