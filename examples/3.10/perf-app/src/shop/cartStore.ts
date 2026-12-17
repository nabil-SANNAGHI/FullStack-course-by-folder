import { shared } from "./store";

// One cart per tenant and user, kept in memory (a database arrives in Part 06).
const carts = shared("carts", () => new Map<string, Map<string, number>>());

function cartOf(tenant: string, user: string): Map<string, number> {
  const key = `${tenant}/${user}`;
  const cart = carts.get(key) ?? new Map<string, number>();
  carts.set(key, cart);
  return cart;
}

export function addLine(
  tenant: string,
  user: string,
  sku: string,
  quantity: number,
): void {
  const cart = cartOf(tenant, user);
  cart.set(sku, (cart.get(sku) ?? 0) + quantity);
}

export function countItems(tenant: string, user: string): number {
  let total = 0;
  for (const quantity of cartOf(tenant, user).values()) total += quantity;
  return total;
}
