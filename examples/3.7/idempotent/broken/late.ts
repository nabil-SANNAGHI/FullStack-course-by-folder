// file: examples/3.7/idempotent/broken/late.ts
import { bodySchema, create, fail, type Reply } from "@/src/api/orders";
import type { OrderStore, Session } from "@/src/api/orders";

// BROKEN: the key is recorded only after the first await.
export async function placeOrderLate(
  s: OrderStore,
  who: Session,
  key: string,
  input: unknown,
): Promise<Reply> {
  const parsed = bodySchema.safeParse(input);
  if (key === "" || !parsed.success) return fail(400, "bad_request", "Bad request.");
  const scope = JSON.stringify([who.tenant, who.user, key]);
  const seen = s.claims.get(scope);
  if (seen !== undefined) return { ...(await seen.reply), status: 200, replayed: true };
  const reply = await create(s, who, parsed.data); // the other request runs here
  s.claims.set(scope, { fingerprint: "", reply: Promise.resolve(reply) });
  return reply;
}
