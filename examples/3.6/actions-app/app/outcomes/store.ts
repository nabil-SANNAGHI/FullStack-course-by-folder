// file: examples/3.6/actions-app/app/outcomes/store.ts
// A stand-in for a database: one order exists, and the sku "FAIL" simulates an outage.
export type Order = { id: string; sku: string };

export const orders: Order[] = [{ id: "o-1", sku: "MUG-01" }];

export function saveOrder(sku: string): Order {
  if (sku === "FAIL") throw new Error("database unavailable");
  const order = { id: `o-${orders.length + 1}`, sku };
  orders.push(order);
  return order;
}
