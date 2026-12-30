// file: acme-orders/api-nest/test/orders-service.test.mts
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { Injectable } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { loadConfig } from "../../server/src/config.mts";
import { createLogger } from "../../server/src/log/logger.mts";
import type { OrderStore } from "../../server/src/store/file-store.mts";
import { OrdersModule } from "../src/orders/orders.module.mts";
import { OrdersService } from "../src/orders/orders.service.mts";
import { CONFIG, LOGGER, ORDER_STORE } from "../src/tokens.mts";
import { TOKEN, memoryStore, order, tempDir } from "./helpers.mts";

interface Setup {
  readonly dir: string;
  readonly store?: OrderStore;
}

// A consumer, as a controller will be (Chapter 5.4): it can inject OrdersService only
// if OrdersModule exports it.
@Injectable()
class Consumer {
  readonly service: OrdersService;
  constructor(service: OrdersService) {
    this.service = service;
  }
}

// OrdersModule with CONFIG and LOGGER overridden: no test here reads process.env.
async function build(t: TestContext, setup: Setup, rows: string[] = []) {
  const config = loadConfig({ API_TOKEN: TOKEN, DATA_DIR: setup.dir });
  let builder = Test.createTestingModule({
    imports: [OrdersModule],
    providers: [Consumer],
  })
    .overrideProvider(CONFIG)
    .useValue(config)
    .overrideProvider(LOGGER)
    .useValue(createLogger({ sink: (line) => void rows.push(line) }));
  if (setup.store !== undefined) {
    builder = builder.overrideProvider(ORDER_STORE).useValue(setup.store);
  }
  const moduleRef = await builder.compile();
  t.after(() => moduleRef.close());
  return { moduleRef, service: moduleRef.get(Consumer).service };
}

test("a valid order is stored and found", async (t) => {
  const { service } = await build(t, { dir: await tempDir(t) });
  assert.deepEqual(await service.place(order("PO-1")), { ok: true, ref: "PO-1" });
  assert.deepEqual(service.find("PO-1"), order("PO-1"));
});

test("an invalid order returns the core's message and stores nothing", async (t) => {
  const { moduleRef, service } = await build(t, { dir: await tempDir(t) });
  const result = await service.place({ ref: "PO-2" });
  assert.equal(result.ok, false);
  assert.match(result.ok ? "" : result.message, /^supplier row is invalid: /);
  assert.equal(moduleRef.get<OrderStore>(ORDER_STORE).size, 0);
  assert.equal(service.find("PO-2"), undefined);
});

test("find of an unknown ref is undefined", async (t) => {
  const { service } = await build(t, { dir: await tempDir(t) });
  assert.equal(service.find("nope"), undefined);
});

test("one order placed row per order, with the ref", async (t) => {
  const rows: string[] = [];
  const { service } = await build(t, { dir: await tempDir(t) }, rows);
  await service.place(order("PO-3"));
  await service.place({ ref: "bad" });
  await service.place(order("PO-4"));
  const placed = rows.map((r) => JSON.parse(r) as { msg: string; ref: string });
  assert.deepEqual(placed.map((r) => [r.msg, r.ref]), [
    ["order placed", "PO-3"],
    ["order placed", "PO-4"],
  ]);
});

test("a store that fails propagates its error and nothing is logged", async (t) => {
  const rows: string[] = [];
  const store = memoryStore(new Error("disk full"));
  const { service } = await build(t, { dir: await tempDir(t), store }, rows);
  await assert.rejects(service.place(order("PO-5")), /disk full/);
  assert.deepEqual(rows, []);
});

test("an overridden store never touches the disk", async (t) => {
  const dir = path.join(await tempDir(t), "data");
  const { service } = await build(t, { dir, store: memoryStore() });
  await service.place(order("PO-6"));
  assert.equal(service.find("PO-6")?.ref, "PO-6");
  assert.equal(existsSync(dir), false);
});
