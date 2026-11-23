// file: acme-orders/web/src/App.tsx
import { useState } from "react";
import { Cart } from "./cart/Cart.tsx";
import type { Product } from "./catalog/ProductCard.tsx";
import { demoOrders } from "./orders/demoOrders.ts";
import { OrderTable } from "./orders/OrderTable.tsx";
import type { Order } from "./orders/OrderTable.tsx";
import { TenantProvider } from "./tenant/TenantContext.tsx";
import type { Tenant } from "./tenant/TenantContext.tsx";

// Module-level constants: the same objects on every render, so the provider's value
// changes only when another tenant is selected (Section 2.5.4).
const tenants: readonly Tenant[] = [
  { id: "acme-demo", currency: "USD", locale: "en-US" },
  { id: "acme-jp", currency: "JPY", locale: "ja-JP" },
];

// Static data for now; Chapter 2.6 loads products from an API.
const productsByTenant: Readonly<Record<string, readonly Product[]>> = {
  "acme-demo": [
    { id: "p-100", name: "Stoneware mug", description: "350 ml, dishwasher safe.",
      price: { amountMinor: 1499, currency: "USD" } },
    { id: "p-200", name: "Desk lamp", description: "Warm LED, 3 brightness levels.",
      price: { amountMinor: 4900, currency: "USD" } },
  ],
  "acme-jp": [
    { id: "p-500", name: "Tea bowl", description: "Hand-glazed, 400 ml.",
      price: { amountMinor: 2200, currency: "JPY" } },
  ],
};

function tenantById(id: string): Tenant {
  const tenant = tenants.find((candidate) => candidate.id === id);
  if (tenant === undefined) throw new Error(`unknown tenant "${id}"`); // never a default
  return tenant;
}

// The compound OrderTable, arranged by its user: which columns sort, and where the
// empty message goes, are decided here, not by props on the table.
function RecentOrders({ orders }: { orders: readonly Order[] }) {
  return (
    <section aria-label="Recent orders">
      <h2>Recent orders</h2>
      <OrderTable orders={orders}>
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <OrderTable.SortHeader column="customer">Customer</OrderTable.SortHeader>
              <OrderTable.SortHeader column="placedAt">Placed</OrderTable.SortHeader>
              <th>Status</th>
              <OrderTable.SortHeader column="total">Total</OrderTable.SortHeader>
            </tr>
          </thead>
          <OrderTable.Rows />
        </table>
        <OrderTable.Empty>No orders yet.</OrderTable.Empty>
      </OrderTable>
    </section>
  );
}

export function App() {
  const [tenantId, setTenantId] = useState("acme-demo");
  const tenant = tenantById(tenantId);
  const products = productsByTenant[tenant.id] ?? [];
  return (
    <TenantProvider tenant={tenant}>
      <header>
        <h1>Acme Orders</h1>
        <label>
          Tenant{" "}
          <select value={tenantId} onChange={(event) => setTenantId(event.target.value)}>
            {tenants.map(({ id }) => (
              <option key={id} value={id}>{id}</option>
            ))}
          </select>
        </label>
      </header>
      <main>
        {/* key: another tenant gets a fresh Cart, never one render of the old cart */}
        <Cart key={tenant.id} products={products} taxRateBps={825} />
        <RecentOrders orders={demoOrders[tenant.id] ?? []} />
      </main>
    </TenantProvider>
  );
}
