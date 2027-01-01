// file: acme-orders/api-nest/test/audit.test.mts
// The in-process order.stored event of Section 5.8.7 becomes a message to the audit
// service: the row carries the tenant and the request id; a service that is down costs
// the request nothing.
import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { OrderAuditPublisher } from "../src/audit/order-audit.publisher.mts";
import { TenantContext } from "../src/tenant/tenant-context.mts";
import { order, rowsLogger } from "./helpers.mts";
import { fakeClient, replies, startQuotes } from "./quote-helpers.mts";
import { acme, globex } from "./tenant-helpers.mts";

const limit = { timeout: 30_000 };
const post = (base: string, body: unknown, headers: object) =>
  fetch(`${base}/orders`, {
    method: "POST", signal: AbortSignal.timeout(20_000),
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

test("a stored order reaches the audit service with its context", limit, async (t) => {
  const { base, service } = await startQuotes(t);
  const headers = { ...acme, "x-request-id": "req-1" };
  assert.equal((await post(base, order("PO-1"), headers)).status, 201);
  await service.audit.until(1);
  assert.deepEqual(service.audit.rows, [
    { tenant: "t-acme", requestId: "req-1", ref: "PO-1" },
  ]);
});

test("two tenants storing at once: each row has its own tenant", limit, async (t) => {
  const { base, service } = await startQuotes(t);
  await Promise.all(["A-1", "A-2", "A-3"].flatMap((ref) => [
    post(base, order(ref), acme), post(base, order(`G${ref}`), globex)]));
  await service.audit.until(6);
  const rows = service.audit.rows.map((r) => `${r.tenant}:${r.ref}`).sort();
  assert.deepEqual(rows, ["t-acme:A-1", "t-acme:A-2", "t-acme:A-3",
    "t-globex:GA-1", "t-globex:GA-2", "t-globex:GA-3"]);
});

test("an audit service that is down: the order stands, the loss is logged", limit,
  async (t) => {
  const { base, rows, until } = await startQuotes(t, { down: true });
  assert.equal((await post(base, order("PO-2"), acme)).status, 201);
  await until(() => rows.some((r) => r["msg"] === "audit event not sent"));
  const lost = rows.filter((r) => r["msg"] === "audit event not sent");
  assert.deepEqual(lost.map((r) => r["ref"]), ["PO-2"]);
});

test("an event with no tenant sends nothing and is not swallowed", async () => {
  const { logger, rows } = rowsLogger();
  const sent: string[] = [];
  const publisher = new OrderAuditPublisher(
    fakeClient((pattern) => { sent.push(pattern); return replies(1); }),
    new TenantContext(), logger);
  await assert.rejects(publisher.onStored({ ref: "PO-9" }), /no tenant/);
  assert.deepEqual(sent, []);
  assert.deepEqual(rows, []);
});
