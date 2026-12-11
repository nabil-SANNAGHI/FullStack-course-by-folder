import * as z from "zod";
import type { Product } from "../products/listProducts";
import {
  claim,
  fail,
  type Order,
  type OrderReply,
  type OrderStore,
} from "../orders/orderStore";
import type { Session } from "../shop/session";

export const orderSchema = z.object({
  sku: z.string().trim().min(3, "Choose a product."),
  quantity: z.int("Enter a whole number.").min(1).max(10),
});

// 401: nobody is signed in. 403: the session belongs to another tenant than the
// `tenant` cookie names. null: carry on. The cookie stub is Section 3.6.7's.
export function refusal(session: Session | null, tenant: string): 401 | 403 | null {
  if (session === null) return 401;
  return session.tenant === tenant ? null : 403;
}

// Stands in for the database write (Part 06).
async function save(
  store: OrderStore,
  who: Session,
  line: { sku: string; quantity: number; priceCents: number },
): Promise<OrderReply> {
  await new Promise((resolve) => setTimeout(resolve, 100));
  const { sku, quantity } = line;
  const totalCents = line.priceCents * quantity;
  const id = `o-${store.orders.length + 1}`;
  const { tenant, user } = who;
  const order: Order = { id, tenant, user, sku, quantity, totalCents };
  store.orders.push(order);
  return { status: 201, body: order, replayed: false };
}

export function placeOrder(
  store: OrderStore,
  catalog: Product[],
  who: Session,
  key: string,
  input: unknown,
): Promise<OrderReply> {
  if (key === "" || key.length > 64) {
    return Promise.resolve(fail(400, "missing_key", "Send an Idempotency-Key header."));
  }
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) {
    return Promise.resolve(fail(400, "invalid_body", "The body has invalid fields."));
  }
  const { sku, quantity } = parsed.data;
  const product = catalog.find((candidate) => candidate.sku === sku);
  if (product === undefined) {
    return Promise.resolve(fail(400, "unknown_product", `No product with SKU ${sku}.`));
  }
  const scope = JSON.stringify([who.tenant, who.user, key]);
  const fingerprint = JSON.stringify([sku, quantity]);
  const line = { sku, quantity, priceCents: product.priceCents };
  return claim(store, scope, fingerprint, () => save(store, who, line));
}

// The caller's own orders: same tenant and same user.
export function ordersOf(store: OrderStore, who: Session): Order[] {
  return store.orders.filter(
    (order) => order.tenant === who.tenant && order.user === who.user,
  );
}
