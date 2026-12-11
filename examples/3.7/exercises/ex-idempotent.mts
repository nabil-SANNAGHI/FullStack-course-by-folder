// file: examples/3.7/exercises/ex-idempotent.mts
// Starter for the exercise "Independent: place an order once" (Section 3.7.13).
export type Body = { sku: string; quantity: number };
export type Order = { id: string; sku: string; quantity: number };
export type Reply = { status: number; order: Order | null; replayed: boolean };
export type Claim = { fingerprint: string; reply: Promise<Reply> };
export type Store = { orders: Order[]; claims: Map<string, Claim> };

export function makeStore(): Store {
  return { orders: [], claims: new Map() };
}

// Stands in for the database write; the sku "down-00" simulates an outage.
export async function create(store: Store, body: Body): Promise<Reply> {
  await new Promise((resolve) => setTimeout(resolve, 20));
  if (body.sku === "down-00") throw new Error("connect ECONNREFUSED");
  const order = { id: `o-${store.orders.length + 1}`, ...body };
  store.orders.push(order);
  return { status: 201, order, replayed: false };
}

// Bug: the key is recorded only after the first await, and the body is never compared.
export async function placeOrder(store: Store, key: string, body: Body): Promise<Reply> {
  if (key === "") return { status: 400, order: null, replayed: false };
  const seen = store.claims.get(key);
  if (seen !== undefined) return { ...(await seen.reply), status: 200, replayed: true };
  const reply = await create(store, body);
  store.claims.set(key, { fingerprint: "", reply: Promise.resolve(reply) });
  return reply;
}
