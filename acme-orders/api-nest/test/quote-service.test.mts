// file: acme-orders/api-nest/test/quote-service.test.mts
// The quote and audit service as a real TCP microservice on port 0, with a plain client
// (Section 5.9.10, level two): what the wire carries and what comes back.
import "reflect-metadata";
import assert from "node:assert/strict";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { ClientProxyFactory, Transport } from "@nestjs/microservices";
import type { ClientProxy } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";
import { startService } from "../src/quote/service.mts";
import { rowsLogger } from "./helpers.mts";

const limit = { timeout: 30_000 };
const lines = [{ sku: "MUG", quantity: 2, unitPriceMinor: 3_000 }];
const meta = (tenant: string, requestId: string) => ({ tenant, requestId });

async function startPair(t: TestContext) {
  const { logger } = rowsLogger();
  const service = await startService(logger);
  const client: ClientProxy = ClientProxyFactory.create({
    transport: Transport.TCP, options: { host: "127.0.0.1", port: service.port },
  });
  t.after(() => client.close(), { timeout: 10_000 });
  t.after(() => service.close(), { timeout: 10_000 });
  await client.connect();
  return { service, client };
}
const call = (client: ClientProxy, pattern: string, message: unknown) =>
  firstValueFrom(client.send(pattern, message));

test("a quote over the wire", limit, async (t) => {
  const { client } = await startPair(t);
  const message = { meta: meta("t-acme", "r-1"), payload: { lines } };
  assert.deepEqual(await call(client, "quote", message), {
    subtotal: { amountMinor: 6_000, currency: "EUR" },
    total: { amountMinor: 6_000, currency: "EUR" },
    applied: ["SAVE5"],
  });
});

test("ping is the readiness check", limit, async (t) => {
  const { client } = await startPair(t);
  assert.equal(await call(client, "ping", {}), "pong");
});

test("an invalid payload comes back as a coded error", limit, async (t) => {
  const { client } = await startPair(t);
  const message = { meta: meta("t-acme", "r"), payload: { lines: [] } };
  await assert.rejects(call(client, "quote", message),
    (e: unknown) => (e as { code?: string }).code === "INVALID_INPUT");
});

test("a message with no tenant is refused", limit, async (t) => {
  const { client } = await startPair(t);
  await assert.rejects(call(client, "quote", { payload: { lines } }),
    (e: unknown) => /no tenant/.test((e as { message: string }).message));
});

test("a pattern nobody handles is an error the caller sees", limit, async (t) => {
  const { client } = await startPair(t);
  await assert.rejects(call(client, "nope", {}), /no matching message handler/i);
});

test("an event is not answered: the row appears after emit", limit, async (t) => {
  const { client, service } = await startPair(t);
  const message = { meta: meta("t-acme", "r-9"), payload: { ref: "PO-1" } };
  await firstValueFrom(client.emit("order.created", message));
  await service.audit.until(1);
  assert.deepEqual(service.audit.rows, [
    { tenant: "t-acme", requestId: "r-9", ref: "PO-1" },
  ]);
});

test("many events from two tenants at once keep their own tenant", limit, async (t) => {
  const { client, service } = await startPair(t);
  const sends = Array.from({ length: 20 }, (_, i) => firstValueFrom(client.emit(
    "order.created", {
      meta: meta(i % 2 === 0 ? "t-acme" : "t-globex", `r-${i}`),
      payload: { ref: `PO-${i}` },
    })));
  await Promise.all(sends);
  await service.audit.until(20);
  assert.equal(service.audit.rows.length, 20);
  for (const row of service.audit.rows) {
    const i = Number(row.ref.slice(3));
    assert.equal(row.tenant, i % 2 === 0 ? "t-acme" : "t-globex");
    assert.equal(row.requestId, `r-${i}`);
  }
});

test("an event with no tenant records nothing; the service goes on", limit,
  async (t) => {
  const { client, service } = await startPair(t);
  await firstValueFrom(client.emit("order.created", { payload: { ref: "PO-X" } }));
  // the same socket answers in order: when ping returns, the event was handled
  assert.equal(await call(client, "ping", {}), "pong");
  assert.deepEqual(service.audit.rows, []);
});

test("the service listens on the loopback address only", limit, async (t) => {
  const { service } = await startPair(t);
  assert.equal(service.host, "127.0.0.1");
});
