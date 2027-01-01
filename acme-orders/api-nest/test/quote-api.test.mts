// file: acme-orders/api-nest/test/quote-api.test.mts
// POST /quotes through the real pipeline to the real service, and the ways the service
// can be wrong: down, slow, or bad input. Port 0 everywhere; no clock wait.
import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import { Controller } from "@nestjs/common";
import { MessagePattern } from "@nestjs/microservices";
import { startService } from "../src/quote/service.mts";
import { order, rowsLogger } from "./helpers.mts";
import { gate, opens } from "./jobs-helpers.mts";
import { startApi, startQuotes, startStub } from "./quote-helpers.mts";
import { acme, globex } from "./tenant-helpers.mts";

const limit = { timeout: 30_000 };
const lines = [{ sku: "MUG", quantity: 2, unitPriceMinor: 3_000 }];
const post = (base: string, body: unknown, headers: object = acme) =>
  fetch(`${base}/quotes`, {
    method: "POST", signal: AbortSignal.timeout(20_000),
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
const priced = (rows: ReadonlyArray<Record<string, unknown>>) =>
  rows.filter((r) => String(r["msg"]).startsWith("priced"));

test("a quote through the API", limit, async (t) => {
  const { base } = await startQuotes(t);
  const res = await post(base, { lines });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {
    subtotal: { amountMinor: 6_000, currency: "EUR" },
    total: { amountMinor: 6_000, currency: "EUR" },
    applied: ["SAVE5"],
  });
});

test("the request id of the HTTP request reaches the service's log", limit, async (t) => {
  const { base, serviceRows } = await startQuotes(t);
  await post(base, { lines }, { ...acme, "x-request-id": "req-from-client" });
  assert.deepEqual(priced(serviceRows).map((r) => r["requestId"]), ["req-from-client"]);
});

test("twenty quotes from two tenants at once all answer", limit, async (t) => {
  const { base } = await startQuotes(t);
  const answers = await Promise.all(Array.from({ length: 20 }, (_, i) =>
    post(base, { lines }, i % 2 === 0 ? acme : globex)));
  assert.deepEqual(answers.map((r) => r.status), Array(20).fill(200));
});

test("a body the edge refuses never reaches the service", limit, async (t) => {
  const { base, serviceRows } = await startQuotes(t);
  assert.equal((await post(base, { lines: [] })).status, 400);
  assert.deepEqual(priced(serviceRows), []);
});

test("no token is a 401 and no call to the service", limit, async (t) => {
  const { base, serviceRows } = await startQuotes(t);
  assert.equal((await post(base, { lines }, {})).status, 401);
  assert.deepEqual(priced(serviceRows), []);
});

test("other methods on /quotes are 405", limit, async (t) => {
  const { base } = await startQuotes(t);
  const res = await fetch(`${base}/quotes`, {
    headers: acme, signal: AbortSignal.timeout(20_000),
  });
  assert.equal(res.status, 405);
  assert.equal(res.headers.get("allow"), "POST");
});

test("a service that is down is a 503 SUPPLIER_UNAVAILABLE", limit, async (t) => {
  const { base } = await startQuotes(t, { down: true });
  const res = await post(base, { lines });
  assert.equal(res.status, 503);
  assert.deepEqual(await res.json(), { error: { code: "SUPPLIER_UNAVAILABLE" } });
});

test("a slow service is a 503 at the deadline, and nobody waits", limit, async (t) => {
  const held = gate();
  const entered = gate();
  opens(t, held); // before anything that holds: a failed assertion must not hang close()
  @Controller()
  class SlowHandler {
    @MessagePattern("quote")
    async quote(): Promise<string> {
      entered.open();
      await held.opened;
      return "late";
    }
  }
  const { port } = await startStub(t, [SlowHandler]);
  const { base } = await startApi(t, { port, deadlineMs: 20 });
  const res = await post(base, { lines });
  assert.equal(res.status, 503);
  await entered.opened; // the service did start the work the caller gave up on
  held.open();
});

test("a body the edge refuses is never sent to the service", limit, async (t) => {
  let calls = 0;
  @Controller()
  class Counting {
    @MessagePattern("quote")
    quote(): object {
      calls += 1;
      return { subtotal: { amountMinor: 0, currency: "EUR" } };
    }
  }
  const { port } = await startStub(t, [Counting]);
  const { base } = await startApi(t, { port });
  assert.equal((await post(base, { lines: [] })).status, 400);
  assert.equal(calls, 0);
  assert.equal((await post(base, { lines })).status, 200);
  assert.equal(calls, 1);
});

test("the quote and audit clients keep their own addresses", limit, async (t) => {
  const quoting = rowsLogger();
  const auditing = rowsLogger();
  const quoteSide = await startService(quoting.logger);
  const auditSide = await startService(auditing.logger);
  t.after(() => quoteSide.close(), { timeout: 10_000 });
  t.after(() => auditSide.close(), { timeout: 10_000 });
  const { base } = await startApi(t, { port: quoteSide.port, auditPort: auditSide.port });
  assert.equal((await post(base, { lines })).status, 200);
  const stored = await fetch(`${base}/orders`, {
    method: "POST", signal: AbortSignal.timeout(20_000),
    headers: { "content-type": "application/json", ...acme },
    body: JSON.stringify(order("PO-1")),
  });
  assert.equal(stored.status, 201);
  // whichever service got the audit event wakes this; the assertions say which
  await Promise.race([quoteSide.audit.until(1), auditSide.audit.until(1)]);
  assert.deepEqual([priced(quoting.rows).length, priced(auditing.rows).length], [1, 0]);
  assert.deepEqual([quoteSide.audit.rows.length, auditSide.audit.rows.length], [0, 1]);
});
