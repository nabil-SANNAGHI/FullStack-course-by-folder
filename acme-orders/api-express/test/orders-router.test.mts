// file: acme-orders/api-express/test/orders-router.test.mts
import assert from "node:assert/strict";
import http from "node:http";
import { Readable } from "node:stream";
import { test } from "node:test";
import type { TestContext } from "node:test";
import express from "express";
import type { SupplierOrder } from "acme-orders";
import { listen } from "../../server/src/http/http-server.mts";
import { silentLogger } from "../../server/src/log/logger.mts";
import type { OrderServerOptions } from "../../server/src/http/http-server.mts";
import type { OrderStore } from "../../server/src/store/file-store.mts";
import { errorHandler } from "../src/errors/error-handler.mts";
import { ordersRouter } from "../src/orders/router.mts";

const limit = { timeout: 30_000 };

const sample: SupplierOrder = {
  ref: "PO-1",
  tenantId: "t1",
  currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
};

// A store that keeps nothing: the router alone is under test, not the file store.
function stubStore(put: OrderStore["put"] = async () => {}): OrderStore {
  return {
    size: 0,
    logSize: 0,
    repairedTail: false,
    get: (ref) => (ref === "PO-1" ? sample : undefined),
    put,
    compact: async () => {},
    close: async () => {},
    [Symbol.asyncDispose]: async () => {},
  };
}

// The router and the error layer on a bare express() (no settings, no other layer),
// on a real server.
async function serve(
  t: TestContext,
  options: Partial<OrderServerOptions> = {},
): Promise<string> {
  const app = express();
  app.use(ordersRouter({
    store: stubStore(),
    exportLines: () => Readable.from(["x\n"]),
    ...options,
  }));
  app.use(errorHandler(silentLogger));
  const server = http.createServer(app);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return `http://127.0.0.1:${await listen(server)}`;
}

test("/orders/export is not captured by :ref", limit, async (t) => {
  const res = await fetch(`${await serve(t)}/orders/export`);
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "x\n");
});

test("a body over bodyLimit is 413 BODY_TOO_LARGE as JSON", limit, async (t) => {
  const url = await serve(t, { bodyLimit: 10 });
  const res = await fetch(`${url}/orders`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(sample),
  });
  assert.equal(res.status, 413);
  assert.ok(res.headers.get("content-type")?.startsWith("application/json"));
  const body = (await res.json()) as { error: { code: string } };
  assert.equal(body.error.code, "BODY_TOO_LARGE");
});

test("a wrong content-type leaves req.body unset: 400", limit, async (t) => {
  const res = await fetch(`${await serve(t)}/orders`, {
    method: "POST",
    headers: { "content-type": "text/plain" },
    body: JSON.stringify(sample),
  });
  assert.equal(res.status, 400);
  const body = (await res.json()) as { error: { code: string } };
  assert.equal(body.error.code, "INVALID_ORDER");
});

test("a rejecting store.put is 500 INTERNAL, with no try/catch", limit, async (t) => {
  const store = stubStore(async () => {
    throw new Error("disk full");
  });
  const res = await fetch(`${await serve(t, { store })}/orders`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(sample),
  });
  assert.equal(res.status, 500);
  assert.equal(res.headers.get("location"), null); // nothing was stored: no Location
  assert.equal(await res.text(), '{"error":{"code":"INTERNAL"}}'); // no "disk full"
});

test("HEAD /orders/PO-1 is 200: Express answers it from the GET", limit, async (t) => {
  const res = await fetch(`${await serve(t)}/orders/PO-1`, { method: "HEAD" });
  assert.equal(res.status, 200);
  assert.equal(await res.text(), "");
});
