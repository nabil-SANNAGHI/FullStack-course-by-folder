// file: acme-orders/api-nest/test/orders-controller.test.mts
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { Test } from "@nestjs/testing";
import type { OrderStore } from "../../server/src/store/file-store.mts";
import { CoreModule } from "../src/core/core.module.mts";
import { DataModule } from "../src/data/data.module.mts";
import { OrdersModule } from "../src/orders/orders.module.mts";
import { PipelineModule } from "../src/pipeline/pipeline.module.mts";
import { StoreModule } from "../src/store/store.module.mts";
import { ORDER_STORE } from "../src/tokens.mts";
import { TOKEN, order, rowsLogger, tempDir } from "./helpers.mts";
import { bearer } from "./pipeline-helpers.mts";

const limit = { timeout: 30_000 };

// The orders feature behind real HTTP on port 0, over a real store in a temporary
// folder (the list reads the store's log file). Closing the application closes the
// store; the folder is removed by tempDir. PipelineModule is in the list: without it
// there is no global pipe, and a bad body would be stored and answered 201.
async function start(t: TestContext) {
  const env = { API_TOKEN: TOKEN, DATA_DIR: await tempDir(t) };
  const { logger } = rowsLogger();
  const moduleRef = await Test.createTestingModule({
    imports: [CoreModule.forRoot({ env, logger }), StoreModule.forRoot(),
      DataModule.register({ adapter: "file" }), OrdersModule, PipelineModule],
  }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  t.after(() => app.close());
  await app.listen(0, "127.0.0.1");
  const { port } = app.getHttpServer().address() as AddressInfo;
  const store = moduleRef.get<OrderStore>(ORDER_STORE);
  return { base: `http://127.0.0.1:${port}`, store };
}

// A request that never answers fails after 10 s instead of waiting for the test timeout.
function call(url: string, body?: unknown): Promise<Response> {
  const signal = AbortSignal.timeout(10_000);
  if (body === undefined) return fetch(url, { headers: bearer, signal });
  const headers = { "content-type": "application/json", ...bearer };
  return fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal });
}

test("POST stores the order: 201, Location and { ref }", limit, async (t) => {
  const { base, store } = await start(t);
  const res = await call(`${base}/orders`, order("PO-1"));
  assert.equal(res.status, 201);
  assert.equal(res.headers.get("location"), "/orders/PO-1");
  assert.deepEqual(await res.json(), { ref: "PO-1" });
  assert.deepEqual(store.get("t-acme:PO-1"), { ...order("PO-1"), ref: "t-acme:PO-1" });
});

test("a ref with a slash is encoded in Location and found again", limit, async (t) => {
  const { base } = await start(t);
  const res = await call(`${base}/orders`, order("A/B"));
  assert.equal(res.headers.get("location"), "/orders/A%2FB");
  const found = await call(`${base}/orders/A%2FB`);
  assert.equal(found.status, 200);
  assert.equal(((await found.json()) as { ref: string }).ref, "A/B");
});

test("an invalid body is 400 INVALID_ORDER and nothing is stored", limit, async (t) => {
  const { base, store } = await start(t);
  const res = await call(`${base}/orders`, { ref: "PO-2" });
  assert.equal(res.status, 400);
  const { error } = (await res.json()) as { error: { code: string; message: string } };
  assert.equal(error.code, "INVALID_ORDER");
  assert.match(error.message, /^supplier row is invalid: /);
  assert.equal(store.size, 0);
});

test("a key the schema does not know is stripped", limit, async (t) => {
  const { base, store } = await start(t);
  const res = await call(`${base}/orders`, { ...order("PO-3"), note: "gift" });
  assert.equal(res.status, 201);
  assert.deepEqual(store.get("t-acme:PO-3"), { ...order("PO-3"), ref: "t-acme:PO-3" });
});

test("GET :ref answers the stored order", limit, async (t) => {
  const { base, store } = await start(t);
  await store.put({ ...order("PO-4"), ref: "t-acme:PO-4" });
  const res = await call(`${base}/orders/PO-4`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), order("PO-4"));
});

test("an unknown ref is 404 NOT_FOUND", limit, async (t) => {
  const { base } = await start(t);
  const res = await call(`${base}/orders/nope`);
  assert.equal(res.status, 404);
  const expected = { error: { code: "NOT_FOUND", message: "Not Found" } };
  assert.deepEqual(await res.json(), expected);
});

test("list: the default limit is 20 and the cursor gives the rest", limit, async (t) => {
  const { base, store } = await start(t);
  for (let i = 1; i <= 21; i++) {
    await store.put({ ...order(`PO-${i}`), ref: `t-acme:PO-${i}` });
  }
  const first = await call(`${base}/orders`);
  const page = (await first.json()) as { items: { ref: string }[]; next?: string };
  assert.equal(page.items.length, 20);
  assert.ok(page.next !== undefined);
  const second = await call(`${base}/orders?cursor=${encodeURIComponent(page.next)}`);
  const rest = (await second.json()) as { items: { ref: string }[]; next?: string };
  assert.deepEqual(rest.items.map((o) => o.ref), ["PO-21"]);
  assert.equal(rest.next, undefined);
});

test("an invalid query is 400 INVALID_QUERY", limit, async (t) => {
  const { base } = await start(t);
  for (const query of ["limit=0", "limit=abc", "cursor=%21%21"]) {
    const res = await call(`${base}/orders?${query}`);
    assert.equal(res.status, 400, query);
    const { error } = (await res.json()) as { error: { code: string } };
    assert.equal(error.code, "INVALID_QUERY", query);
  }
});
