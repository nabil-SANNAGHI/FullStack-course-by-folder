// file: acme-orders/api-express/test/create-app.test.mts
// The composition root over the by-hand fake: no file store, a real server on port 0.
import assert from "node:assert/strict";
import http from "node:http";
import { test } from "node:test";
import type { TestContext } from "node:test";
import type { SupplierOrder } from "acme-orders";
import { listen } from "../../server/src/http/http-server.mts";
import { silentLogger } from "../../server/src/log/logger.mts";
import { encodeCursor } from "../../server/src/codec/cursor.mts";
import { createApp } from "../src/create-app.mts";
import type { AppDeps } from "../src/create-app.mts";
import { createFakeRepository } from "./fake-repository.mts";

const limit = { timeout: 30_000 };

function order(ref: string): SupplierOrder {
  return {
    ref,
    tenantId: "t1",
    currency: "EUR",
    lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
  };
}

async function serve(t: TestContext, deps: Partial<AppDeps> = {}): Promise<string> {
  const repository = deps.repository ?? createFakeRepository([order("PO-1")]);
  const app = createApp({ logger: silentLogger, repository, ...deps });
  const server = http.createServer(app);
  t.after(() => {
    server.closeAllConnections();
    server.close();
  });
  return `http://127.0.0.1:${await listen(server)}`;
}

const status = async (url: string, init?: RequestInit) => (await fetch(url, init)).status;

test("the prefix is a mount: /v1/orders answers, /orders and /V1/orders are 404", limit,
  async (t) => {
    const url = await serve(t, { prefix: "/v1" });
    assert.equal(await status(`${url}/v1/orders/PO-1`), 200);
    const bare = await fetch(`${url}/orders/PO-1`);
    assert.equal(bare.status, 404);
    assert.equal(await bare.text(), '{"error":{"code":"NOT_FOUND"}}');
    assert.equal(await status(`${url}/V1/orders/PO-1`), 404);
  });

test("/health stays outside the prefix", limit, async (t) => {
  const url = await serve(t, { prefix: "/v1" });
  assert.equal(await status(`${url}/health`), 200);
  assert.equal(await status(`${url}/v1/health`), 404);
  assert.equal(await status(`${url}/health/`), 404);
  assert.equal(await status(`${url}/HEALTH`), 404);
  assert.equal(await status(`${url}/health`, { method: "POST" }), 405);
});

test("createApp refuses a bad prefix at start, and accepts the good ones", () => {
  const repository = createFakeRepository();
  for (const prefix of ["v1", "/v1/", "//", "/v 1", "/api//v1"]) {
    assert.throws(() => createApp({ logger: silentLogger, repository, prefix }),
      (error: unknown) => error instanceof RangeError && error.message.includes(prefix));
  }
  for (const prefix of ["", "/", "/v1", "/api/v1", "/v1.2", "/my-api"]) {
    assert.doesNotThrow(() => createApp({ logger: silentLogger, repository, prefix }));
  }
});

test("two apps in one process answer their own data", limit, async (t) => {
  const a = await serve(t, { repository: createFakeRepository([order("A-1")]) });
  const b = await serve(t, { repository: createFakeRepository([order("B-1")]) });
  assert.deepEqual([await status(`${a}/orders/A-1`), await status(`${a}/orders/B-1`)],
    [200, 404]);
  assert.deepEqual([await status(`${b}/orders/A-1`), await status(`${b}/orders/B-1`)],
    [404, 200]);
});

test("HEAD is answered by the GET handler and OPTIONS is 405: the documented differences",
  limit, async (t) => {
    const repository = createFakeRepository([order("PO-1")]);
    const url = await serve(t, { repository });
    const head = await fetch(`${url}/orders/PO-1`, { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), "");
    const options = await fetch(`${url}/orders/PO-1`, { method: "OPTIONS" });
    assert.equal(options.status, 405);
    assert.equal(options.headers.get("allow"), "GET");
    assert.equal(repository.calls.exportLines, 0);
    await (await fetch(`${url}/orders/export`, { method: "HEAD" })).arrayBuffer();
    assert.equal(repository.calls.exportLines, 1); // the export handler ran for a HEAD
  });

test("GET /orders?limit=1 pages through the fake, and a forged cursor is 400", limit,
  async (t) => {
    const url = await serve(t, {
      repository: createFakeRepository([order("A"), order("B")]),
    });
    const first = (await (await fetch(`${url}/orders?limit=1`)).json()) as {
      items: { ref: string }[];
      next?: string;
    };
    assert.deepEqual(first.items.map((o) => o.ref), ["A"]);
    const second = await fetch(`${url}/orders?limit=1&cursor=${first.next}`);
    assert.deepEqual(((await second.json()) as { items: { ref: string }[] })
      .items.map((o) => o.ref), ["B"]);
    const forged = encodeCursor({ createdAtMs: 1, id: "B" });
    const refused = await fetch(`${url}/orders?cursor=${forged}`);
    assert.equal(refused.status, 400);
    assert.equal(await refused.text(),
      '{"error":{"code":"INVALID_INPUT","message":"cursor does not match"}}');
  });
