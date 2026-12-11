// file: examples/3.7/idempotent/orders.ts
import * as z from "zod";

export type Session = { tenant: string; user: string };
export type Order = { id: string; tenant: string; sku: string; quantity: number };
export type ApiError = { error: { code: string; message: string } };
export type Reply = { status: number; body: Order | ApiError; replayed: boolean };
export type Claim = { fingerprint: string; reply: Promise<Reply> };
export type OrderStore = { orders: Order[]; claims: Map<string, Claim> };

export const bodySchema = z.object({
  sku: z.string().trim().min(3, "Choose a product."),
  quantity: z.int("Enter a whole number.").min(1).max(10),
});
export type OrderInput = z.infer<typeof bodySchema>;

const SESSIONS: Record<string, Session> = {
  "tok-ana": { tenant: "acme", user: "ana" },
  "tok-bo": { tenant: "globex", user: "bo" },
};

export function sessionFor(token: string | undefined): Session | null {
  return token === undefined ? null : (SESSIONS[token] ?? null);
}

export function fail(status: number, code: string, message: string): Reply {
  return { status, body: { error: { code, message } }, replayed: false };
}

export function makeStore(): OrderStore {
  return { orders: [], claims: new Map() };
}

// One store per process, shared by every copy of this module (Section 3.7.8).
const root = globalThis as typeof globalThis & { __orderStore?: OrderStore };
root.__orderStore ??= makeStore();
export const store: OrderStore = root.__orderStore;

// Stands in for the database write; "down-00" simulates an outage.
export async function create(s: OrderStore, who: Session, d: OrderInput): Promise<Reply> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  if (d.sku === "down-00") throw new Error("connect ECONNREFUSED 10.0.0.5:5432");
  const order = { id: `o-${s.orders.length + 1}`, tenant: who.tenant, ...d };
  s.orders.push(order);
  return { status: 201, body: order, replayed: false };
}

export function placeOrder(
  s: OrderStore,
  who: Session,
  key: string,
  input: unknown,
): Promise<Reply> {
  if (key === "" || key.length > 64) {
    return Promise.resolve(fail(400, "missing_key", "Send an Idempotency-Key header."));
  }
  const parsed = bodySchema.safeParse(input);
  if (!parsed.success) {
    return Promise.resolve(fail(400, "invalid_body", "The body has invalid fields."));
  }
  const fingerprint = JSON.stringify([parsed.data.sku, parsed.data.quantity]);
  const scope = JSON.stringify([who.tenant, who.user, key]);
  const claim = s.claims.get(scope);
  if (claim !== undefined) {
    if (claim.fingerprint !== fingerprint) {
      const message = "This key was used for another body.";
      return Promise.resolve(fail(409, "key_reused", message));
    }
    return claim.reply.then((r) => ({ ...r, status: 200, replayed: true }));
  }
  // No await between the check above and the claim below.
  const reply = create(s, who, parsed.data);
  s.claims.set(scope, { fingerprint, reply });
  reply.catch(() => s.claims.delete(scope)); // a failed attempt releases the key
  return reply;
}

export function listOrders(s: OrderStore, who: Session): Order[] {
  return s.orders.filter((order) => order.tenant === who.tenant);
}
