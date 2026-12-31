// file: acme-orders/api-nest/test/orders-batch.test.mts
// POST /orders/batch (this app only): one unit through the interceptor, over each
// adapter.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { test } from "node:test";
import { Test } from "@nestjs/testing";
import { AppModule } from "../src/app.module.mts";
import { TOKEN, order, tempDir } from "./helpers.mts";
import type { Row } from "./helpers.mts";
import { acme, startTenanted } from "./tenant-helpers.mts";

const limit = { timeout: 30_000 };
interface ErrorBody { readonly error: { readonly code: string } }
const json = { "content-type": "application/json", ...acme };
const postBatch = (base: string, orders: unknown[]) =>
  fetch(`${base}/orders/batch`, {
    method: "POST", headers: json, body: JSON.stringify({ orders }),
  });
const listed = async (base: string): Promise<string[]> => {
  const res = await fetch(`${base}/orders`, { headers: acme });
  return ((await res.json()) as { items: { ref: string }[] }).items.map((o) => o.ref);
};
const placed = (rows: Row[]) => rows.filter((r) => String(r["msg"]).includes("placed"))
  .map((r) => [r["msg"], r["count"]]);

for (const adapter of ["file", "memory", "sqlite"] as const) {
  test(`${adapter}: a batch stores every order and says how many`, limit, async (t) => {
    const { base, rows } = await startTenanted(t, {}, adapter);
    const res = await postBatch(base, [order("B-1"), order("B-2"), order("B-3")]);
    assert.deepEqual([res.status, await res.json()], [201, { stored: 3 }]);
    assert.deepEqual(await listed(base), ["B-1", "B-2", "B-3"]);
    // one row for the unit, written after the commit; not one row per order
    assert.deepEqual(placed(rows), [["orders placed", 3]]);
  });
}

test("sqlite: a table rule that fails the third order stores none and logs nothing",
  limit, async (t) => {
    const { base, rows } = await startTenanted(t, {}, "sqlite");
    // 65 characters pass the Zod schema; only the table's CHECK refuses them
    const third = order("R".repeat(65));
    const res = await postBatch(base, [order("B-1"), order("B-2"), third]);
    assert.equal(res.status, 400);
    assert.deepEqual(await res.json(),
      { error: { code: "INVALID_INPUT", message: "the order breaks a storage rule" } });
    assert.deepEqual(await listed(base), []);
    assert.deepEqual(placed(rows), []); // no row before a commit that never came
  });

test("a body the schema refuses is a 400 before any write; the bounds are 1 and 100",
  limit, async (t) => {
    const { base } = await startTenanted(t, {}, "memory");
    const bad = { ...order("B-2"), lines: [], currency: "euro" };
    const refused = await postBatch(base, [order("B-1"), bad]);
    // the schema answers, not the adapter (whose refusal is INVALID_INPUT)
    assert.deepEqual([refused.status, ((await refused.json()) as ErrorBody).error.code],
      [400, "INVALID_ORDER"]);
    assert.deepEqual(await listed(base), []);
    assert.equal((await postBatch(base, [])).status, 400); // at least one order
    const many = Array.from({ length: 101 }, (_, i) => order(`M-${i}`));
    assert.equal((await postBatch(base, many)).status, 400); // at most 100
    assert.equal((await postBatch(base, many.slice(1))).status, 201);
    assert.equal((await postBatch(base, [order("ONE")])).status, 201); // exactly one
  });

test("through AppModule the batch body is parsed, and the memory adapter opens no folder",
  limit, async (t) => {
    const dir = path.join(await tempDir(t), "data"); // not created: no StoreModule
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule.register({
        env: { API_TOKEN: TOKEN, DATA_DIR: dir }, adapter: "memory",
      })],
    }).compile();
    const app = moduleRef.createNestApplication({ logger: false, bodyParser: false });
    t.after(() => app.close());
    await app.listen(0, "127.0.0.1");
    const { port } = app.getHttpServer().address() as AddressInfo;
    const base = `http://127.0.0.1:${port}`;
    const res = await postBatch(base, [order("B-1")]);
    assert.deepEqual([res.status, await res.json(), existsSync(dir)],
      [201, { stored: 1 }, false]);
    // only the POST of the batch is parsed: a broken body on another method is 405
    const broken = await fetch(`${base}/orders/batch`, {
      method: "DELETE", headers: json, body: "{",
    });
    assert.deepEqual([broken.status, broken.headers.get("allow")], [405, "POST"]);
  });

test("another method on /orders/batch is 405 with Allow", limit, async (t) => {
  const { base } = await startTenanted(t, {}, "memory");
  const res = await fetch(`${base}/orders/batch`, { headers: acme });
  assert.deepEqual([res.status, res.headers.get("allow")], [405, "POST"]);
});

test("a ref twice in one batch is a 400 and stores nothing", limit, async (t) => {
  const { base, rows } = await startTenanted(t, {}, "memory");
  const res = await postBatch(base, [order("D-1"), order("D-2"), order("D-1")]);
  assert.deepEqual([res.status, ((await res.json()) as ErrorBody).error.code],
    [400, "INVALID_ORDER"]);
  assert.deepEqual(await listed(base), []);
  assert.deepEqual(placed(rows), []);
  assert.equal((await postBatch(base, [order("D-1"), order("D-2")])).status, 201);
});

test("a ref named batch or export is shadowed by the fixed routes (Section 5.4.2)",
  limit, async (t) => {
    const { base } = await startTenanted(t, {}, "memory");
    for (const ref of ["batch", "export"]) {
      const res = await fetch(`${base}/orders`, {
        method: "POST", headers: json, body: JSON.stringify(order(ref)),
      });
      // the order is stored and listed; its Location header leads to a fixed route
      assert.deepEqual([res.status, res.headers.get("location")],
        [201, `/orders/${ref}`]);
    }
    assert.deepEqual(await listed(base), ["batch", "export"]);
    const batch = await fetch(`${base}/orders/batch`, { headers: acme });
    assert.deepEqual([batch.status, batch.headers.get("allow")], [405, "POST"]);
    // GET /orders/export is the staff export (NDJSON), not the order named export
    const exported = await fetch(`${base}/orders/export`, { headers: acme });
    assert.deepEqual([exported.status, exported.headers.get("content-type")],
      [200, "application/x-ndjson"]);
  });
