// file: examples/3.7/solutions/ex-idempotent.mts
export type Body = { sku: string; quantity: number };
export type Order = { id: string; sku: string; quantity: number };
export type Reply = { status: number; order: Order | null; replayed: boolean };
export type Claim = { fingerprint: string; reply: Promise<Reply> };
export type Store = { orders: Order[]; claims: Map<string, Claim> };

export function makeStore(): Store {
  return { orders: [], claims: new Map() };
}

export async function create(store: Store, body: Body): Promise<Reply> {
  await new Promise((resolve) => setTimeout(resolve, 20));
  if (body.sku === "down-00") throw new Error("connect ECONNREFUSED");
  const order = { id: `o-${store.orders.length + 1}`, ...body };
  store.orders.push(order);
  return { status: 201, order, replayed: false };
}

// Not async: nothing may run between the check and the claim.
export function placeOrder(store: Store, key: string, body: Body): Promise<Reply> {
  if (key === "") {
    return Promise.resolve({ status: 400, order: null, replayed: false });
  }
  const fingerprint = JSON.stringify([body.sku, body.quantity]);
  const seen = store.claims.get(key);
  if (seen !== undefined) {
    if (seen.fingerprint !== fingerprint) {
      return Promise.resolve({ status: 409, order: null, replayed: false });
    }
    return seen.reply.then((reply) => ({ ...reply, status: 200, replayed: true }));
  }
  const reply = create(store, body); // starts the write, claims below, no await between
  store.claims.set(key, { fingerprint, reply });
  reply.catch(() => store.claims.delete(key)); // a failed attempt releases the key
  return reply;
}
