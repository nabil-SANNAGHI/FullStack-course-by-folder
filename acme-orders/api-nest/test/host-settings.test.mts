// file: acme-orders/api-nest/test/host-settings.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { openTempStore } from "../../api-contract/store-fixture.mts";
import type { Scenario } from "../../api-contract/order-api.suite.mts";
import { listen } from "../../server/src/http/http-server.mts";
import type { OrderServerOptions } from "../../server/src/http/http-server.mts";
import { createNestHost } from "../src/nest-host.mts";
import { TOKEN, order, rowsLogger } from "./helpers.mts";
import { bearer, shopper } from "./pipeline-helpers.mts";

const limit = { timeout: 30_000 };
const json = { "content-type": "application/json" };

// Nest as createNestHost builds it, on port 0, over a real store in a temporary folder.
// `more` adds to the options that startApp would pass (bodyLimit, for one).
async function start(
  t: TestContext,
  scenario: Scenario = "normal",
  more: Partial<OrderServerOptions> = {},
): Promise<string> {
  const fixture = await openTempStore(scenario);
  const host = createNestHost({ API_TOKEN: TOKEN });
  const server = await host.createServer({ ...fixture.options, ...more });
  const port = await listen(server);
  t.after(async () => {
    server.closeAllConnections();
    server.close();
    await host.close();
    await fixture.dispose();
  });
  return `http://127.0.0.1:${port}`;
}

const post = (url: string, body: string) =>
  fetch(`${url}/orders`, { method: "POST", headers: { ...json, ...bearer }, body });

test("the export streams the orders as NDJSON, ahead of :ref", limit, async (t) => {
  const url = await start(t);
  await post(url, JSON.stringify(order("PO-1")));
  await post(url, JSON.stringify(order("PO-2")));
  const res = await fetch(`${url}/orders/export`, { headers: bearer });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "application/x-ndjson");
  const rows = (await res.text()).trim().split("\n");
  assert.deepEqual(rows.map((r) => (JSON.parse(r) as { ref: string }).ref),
    ["PO-1", "PO-2"]);
  const refused = await fetch(`${url}/orders/export`, { headers: shopper });
  assert.equal(refused.status, 403); // the export is for staff
});

test("the default body limit is 1 MiB: one byte more is 413", limit, async (t) => {
  const url = await start(t);
  const shell = JSON.stringify({ ...order("PO-1"), pad: "" });
  const padded = (size: number) =>
    JSON.stringify({ ...order("PO-1"), pad: "x".repeat(size - shell.length) });
  assert.equal(Buffer.byteLength(padded(1_048_576)), 1_048_576);
  assert.equal((await post(url, padded(1_048_576))).status, 201); // an unknown key
  assert.equal((await post(url, padded(1_048_577))).status, 413); // status only
});

test("the path is case and slash sensitive; a ref's case is data", limit, async (t) => {
  const url = await start(t);
  for (const ref of ["PO-1", "po-1"]) await post(url, JSON.stringify(order(ref)));
  for (const ref of ["PO-1", "po-1"]) {
    const res = await fetch(`${url}/orders/${ref}`, { headers: bearer });
    assert.equal(res.status, 200, ref);
    assert.equal(((await res.json()) as { ref: string }).ref, ref); // not folded
  }
  for (const path of ["/orders/", "/ORDERS/PO-1", "/orders/export/"]) {
    const res = await fetch(`${url}${path}`, { headers: bearer });
    assert.equal(res.status, 404, path);
  }
});

test("x-powered-by and etag are not sent, not even on a 500", limit, async (t) => {
  const url = await start(t);
  await post(url, JSON.stringify(order("PO-1")));
  for (const path of ["/health", "/orders/PO-1", "/orders"]) {
    const res = await fetch(`${url}${path}`, { headers: bearer });
    assert.equal(res.status, 200, path);
    assert.equal(res.headers.get("x-powered-by"), null, path);
    assert.equal(res.headers.get("etag"), null, path);
  }
  // The store's put rejects: status only. The filter logs the failure, into rows.
  const failing = await start(t, "failing-put", { logger: rowsLogger().logger });
  const res = await post(failing, JSON.stringify(order("PO-2")));
  assert.equal(res.status, 500);
  assert.equal(res.headers.get("x-powered-by"), null);
});

test("bodyLimit from the options is applied, at its boundary", limit, async (t) => {
  const body = JSON.stringify(order("PO-1"));
  const size = Buffer.byteLength(body);
  const exact = await start(t, "normal", { bodyLimit: size });
  assert.equal((await post(exact, body)).status, 201);
  const short = await start(t, "normal", { bodyLimit: size - 1 });
  assert.equal((await post(short, body)).status, 413);
  const small = await start(t, "small-limit"); // the fixture's own 64 bytes
  assert.equal((await post(small, body)).status, 413);
});
