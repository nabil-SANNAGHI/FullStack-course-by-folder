import type { ApiError } from "../api/products";
import { shared } from "../shop/store";

export type Order = {
  id: string;
  tenant: string;
  user: string;
  sku: string;
  quantity: number;
  totalCents: number;
};

export type OrderReply = { status: number; body: Order | ApiError; replayed: boolean };

export function fail(status: number, code: string, message: string): OrderReply {
  return { status, body: { error: { code, message } }, replayed: false };
}

// A claim records a key before its work finishes (Section 3.7.9).
type Claim = { fingerprint: string; reply: Promise<OrderReply> };
export type OrderStore = { orders: Order[]; claims: Map<string, Claim> };

export function makeStore(): OrderStore {
  return { orders: [], claims: new Map() };
}

// One store per process, shared by routes, pages and actions (Section 3.7.8).
export const orderStore = shared("orders", makeStore);

// Check and claim in one synchronous step: no await between them, so two requests
// with one key cannot both start the work.
export function claim(
  store: OrderStore,
  scope: string,
  fingerprint: string,
  work: () => Promise<OrderReply>,
): Promise<OrderReply> {
  const seen = store.claims.get(scope);
  if (seen !== undefined) {
    if (seen.fingerprint !== fingerprint) {
      const message = "This key was used for another body.";
      return Promise.resolve(fail(409, "key_reused", message));
    }
    return seen.reply.then((reply) => ({ ...reply, status: 200, replayed: true }));
  }
  const reply = work();
  store.claims.set(scope, { fingerprint, reply });
  reply.catch(() => store.claims.delete(scope)); // a failed attempt releases the key
  return reply;
}
