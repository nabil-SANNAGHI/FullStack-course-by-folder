// file: acme-orders/api-express/test/express-server.test.mts
import assert from "node:assert/strict";
import { once } from "node:events";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { PassThrough } from "node:stream";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { openTempStore } from "../../api-contract/store-fixture.mts";
import { drainServer } from "../../server/src/http/drain.mts";
import { createHealth, withProbes } from "../../server/src/http/probes.mts";
import type { OrderServerOptions } from "../../server/src/http/http-server.mts";
import { createExpressServer } from "../src/http-server.mts";

const limit = { timeout: 30_000 };

// An Express server over a temporary store, listening on port 0, closed in t.after().
async function start(t: TestContext, extra: Partial<OrderServerOptions> = {}) {
  const fixture = await openTempStore();
  const server = createExpressServer({ ...fixture.options, ...extra });
  t.after(async () => {
    server.closeAllConnections();
    server.close();
    await fixture.dispose();
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return { server, url, fixture };
}

// Node keeps the check interval on the server; @types/node does not declare it.
type Checked = Server & { readonly connectionsCheckingInterval: number };
const timeouts = (server: Server) => ({
  headers: server.headersTimeout,
  request: server.requestTimeout,
  keepAlive: server.keepAliveTimeout,
  check: (server as Checked).connectionsCheckingInterval,
});

test("the four options are on the server, with their defaults", limit, async (t) => {
  const { server } = await start(t, {
    headersTimeout: 11_000,
    requestTimeout: 22_000,
    keepAliveTimeout: 3_300,
    checkIntervalMs: 4_400,
  });
  assert.deepEqual(timeouts(server), {
    headers: 11_000, request: 22_000, keepAlive: 3_300, check: 4_400,
  });
  const defaults = await start(t);
  assert.deepEqual(timeouts(defaults.server), {
    headers: 60_000, request: 300_000, keepAlive: 5_000, check: 30_000,
  });
});

test("withProbes answers /livez and /readyz in front of Express", limit, async (t) => {
  const { server, url } = await start(t);
  const health = createHealth();
  withProbes(server, health);
  health.markReady();
  assert.equal((await fetch(`${url}/livez`)).status, 200);
  assert.equal((await fetch(`${url}/readyz`)).status, 200);
  const order = await fetch(`${url}/health`); // not a probe: the Express app answers
  assert.deepEqual(await order.json(), { status: "ok" });
  assert.ok(order.headers.get("x-request-id")); // its context layer ran
  health.markDraining();
  assert.equal((await fetch(`${url}/readyz`)).status, 503);
});

test("drainServer lets a handler in flight finish", limit, async (t) => {
  const source = new PassThrough();
  const { server, url } = await start(t, { exportLines: () => source });
  source.write("first\n"); // Express sends its headers with the first byte
  const signal = AbortSignal.timeout(20_000);
  const res = await fetch(`${url}/orders/export`, { signal });
  const reader = res.body?.getReader();
  assert.ok(reader);
  const text: string[] = [];
  const read = async (): Promise<void> => {
    const chunk = await reader.read();
    if (chunk.value !== undefined) text.push(new TextDecoder().decode(chunk.value));
  };
  await read(); // the handler is now in flight: headers and one line are out
  const drained = drainServer(server, { timeoutMs: 20_000 });
  await assert.rejects(fetch(`${url}/health`), { name: "TypeError" }); // no new request
  source.end("last\n"); // the handler finishes
  while (text.join("") !== "first\nlast\n") await read();
  assert.deepEqual(await drained, { forced: false, openAtDeadline: 0 });
});

test("a configured bodyLimit reaches the router", limit, async (t) => {
  const { url } = await start(t, { bodyLimit: 10 });
  const post = (body: string) => fetch(`${url}/orders`, {
    method: "POST", headers: { "content-type": "application/json" }, body,
  });
  const exact = await post('{"a":1234}'); // 10 bytes: parsed, then refused as an order
  assert.equal(exact.status, 400);
  const body = (await exact.json()) as { error: { code: string } };
  assert.equal(body.error.code, "INVALID_ORDER");
  assert.equal((await post('{"a":12345}')).status, 413); // 11 bytes: over the limit
});
