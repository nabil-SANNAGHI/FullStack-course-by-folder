// file: acme-orders/api-nest/test/orders-service.test.mts
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import path from "node:path";
import { createInterface } from "node:readline";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { Injectable } from "@nestjs/common";
import { EventEmitter2 } from "@nestjs/event-emitter";
import { Test } from "@nestjs/testing";
import { decodeCursor } from "../../server/src/codec/cursor.mts";
import type { OrderStore } from "../../server/src/store/file-store.mts";
import { CoreModule } from "../src/core/core.module.mts";
import { DataModule } from "../src/data/data.module.mts";
import { createMemoryAdapter } from "../src/data/memory-adapter.mts";
import type { OrderRepository } from "../src/data/order-repository.mts";
import { CurrentUnit, TransactionManager } from "../src/data/transaction.mts";
import { OrdersModule } from "../src/orders/orders.module.mts";
import { OrdersService } from "../src/orders/orders.service.mts";
import { StoreModule } from "../src/store/store.module.mts";
import { TenantContext } from "../src/tenant/tenant-context.mts";
import { ORDER_STORE } from "../src/tokens.mts";
import { TOKEN, memoryStore, order, rowsLogger, tempDir } from "./helpers.mts";

interface Setup {
  readonly dir: string;
  readonly store?: OrderStore; // given: StoreModule borrows it; absent: it owns one
}

// A consumer outside OrdersModule (its own controller reaches the service from inside):
// it can inject OrdersService only if OrdersModule exports it.
@Injectable()
class Consumer {
  readonly service: OrdersService;
  constructor(service: OrdersService) {
    this.service = service;
  }
}

// OrdersModule over the two global modules, with a logger whose rows are read.
async function build(t: TestContext, setup: Setup) {
  const env = { API_TOKEN: TOKEN, DATA_DIR: setup.dir };
  const { logger, rows } = rowsLogger();
  const moduleRef = await Test.createTestingModule({
    imports: [
      CoreModule.forRoot({ env, logger }),
      StoreModule.forRoot({ store: setup.store }),
      DataModule.register({ adapter: "file" }),
      OrdersModule,
    ],
    providers: [Consumer],
  }).compile();
  t.after(() => moduleRef.close());
  // The service reads the tenant of the request: outside one it fails closed, so a test
  // runs its body as a request of tenant t-acme.
  const tenants = moduleRef.get(TenantContext);
  const inTenant = <T,>(id: string, fn: () => T): T =>
    tenants.run(() => { tenants.resolve(id); return fn(); });
  return { moduleRef, rows, service: moduleRef.get(Consumer).service, inTenant };
}

test("a validated order is stored and found", async (t) => {
  const { moduleRef, service, inTenant } = await build(t, { dir: await tempDir(t) });
  await inTenant("t-acme", async () => {
    await service.place(order("PO-1"));
    assert.deepEqual(await service.find("PO-1"), order("PO-1"));
    const raw = moduleRef.get<OrderStore>(ORDER_STORE).get("t-acme:PO-1");
    assert.equal(raw?.ref, "t-acme:PO-1");
  });
});

test("find of an unknown ref is undefined", async (t) => {
  const { service, inTenant } = await build(t, { dir: await tempDir(t) });
  await inTenant("t-acme", async () => {
    assert.equal(await service.find("nope"), undefined);
  });
});

test("one order placed row per placed order, with the ref", async (t) => {
  const { rows, service, inTenant } = await build(t, { dir: await tempDir(t) });
  await inTenant("t-acme", async () => {
    await service.place(order("PO-3"));
    await service.place(order("PO-4"));
    assert.deepEqual(rows.map((r) => [r["msg"], r["ref"], r["app"]]), [
      ["order placed", "PO-3", "api-nest"],
      ["order placed", "PO-4", "api-nest"],
    ]);
  });
});

test("a store that fails propagates its error and nothing is logged", async (t) => {
  const store = memoryStore(new Error("disk full"));
  const { rows, service, inTenant } = await build(t, { dir: await tempDir(t), store });
  await inTenant("t-acme", async () => {
    await assert.rejects(service.place(order("PO-5")), /disk full/);
    assert.deepEqual(rows, []);
  });
});

test("place inside a unit that fails logs nothing: the row waits for the commit",
  async (t) => {
    const { moduleRef, rows, service, inTenant } =
      await build(t, { dir: await tempDir(t) });
    const manager = moduleRef.get(TransactionManager);
    await inTenant("t-acme", async () => {
      await assert.rejects(manager.run(async () => {
        await service.place(order("PO-14"));
        throw new Error("boom");
      }), /boom/);
      assert.deepEqual(rows, []);
      assert.equal(await service.find("PO-14"), undefined);
    });
  });

test("placeMany stores every order or none, and logs one row after the commit",
  async (t) => {
    const { rows, service, inTenant } = await build(t, { dir: await tempDir(t) });
    await inTenant("t-acme", async () => {
      const bad = order(""); // every adapter refuses an empty ref (Section 5.7.6)
      await assert.rejects(
        service.placeMany([order("PO-15"), order("PO-16"), bad]),
        { code: "INVALID_INPUT" });
      assert.equal(await service.find("PO-15"), undefined);
      assert.deepEqual(rows, []);
      await service.placeMany([order("PO-15"), order("PO-16")]);
      assert.equal((await service.find("PO-16"))?.ref, "PO-16");
      assert.deepEqual(rows.map((r) => [r["msg"], r["count"]]), [["orders placed", 2]]);
    });
  });

test("placeMany passes on an error of the repository, and logs nothing", async () => {
  const { logger, rows } = rowsLogger();
  const failing: OrderRepository = {
    ...createMemoryAdapter({ tenant: () => "t-acme" }),
    put: async () => { throw new Error("disk full"); },
  };
  const manager = new TransactionManager(failing, new CurrentUnit());
  const service = new OrdersService(logger, failing, manager, new EventEmitter2());
  await assert.rejects(service.placeMany([order("PO-18")]), /disk full/);
  assert.deepEqual(rows, []);
});

test("a borrowed store never touches the disk", async (t) => {
  const dir = path.join(await tempDir(t), "data");
  const { service, inTenant } = await build(t, { dir, store: memoryStore() });
  await inTenant("t-acme", async () => {
    await service.place(order("PO-6"));
    assert.equal((await service.find("PO-6"))?.ref, "PO-6");
    assert.equal(existsSync(dir), false);
  });
});

test("list pages the log by cursor and the last page has no next", async (t) => {
  const { service, inTenant } = await build(t, { dir: await tempDir(t) });
  await inTenant("t-acme", async () => {
    for (const ref of ["PO-7", "PO-8", "PO-9"]) await service.place(order(ref));
    const first = await service.list({ limit: 2 });
    assert.deepEqual(first.items.map((o) => o.ref), ["PO-7", "PO-8"]);
    assert.ok(first.next !== undefined);
    const cursor = decodeCursor(first.next);
    const second = await service.list({ limit: 2, cursor });
    assert.deepEqual(second.items.map((o) => o.ref), ["PO-9"]);
    assert.equal(second.next, undefined);
  });
});

test("exportLines streams the log, one JSON line per put", async (t) => {
  const { service, inTenant } = await build(t, { dir: await tempDir(t) });
  await inTenant("t-acme", async () => {
    await service.place(order("PO-10"));
    await service.place(order("PO-11"));
    const lines: string[] = [];
    for await (const line of createInterface({ input: service.exportLines() })) {
      lines.push(line);
    }
    assert.deepEqual(lines.map((l) => (JSON.parse(l) as { ref: string }).ref),
      ["PO-10", "PO-11"]);
  });
});

test("a cursor whose id is not the ref at its position is refused", async (t) => {
  const { service, inTenant } = await build(t, { dir: await tempDir(t) });
  await inTenant("t-acme", async () => {
    for (const ref of ["PO-12", "PO-13"]) await service.place(order(ref));
    const first = await service.list({ limit: 1 });
    assert.ok(first.next !== undefined);
    const real = decodeCursor(first.next);
    await assert.rejects(service.list({ limit: 1, cursor: { ...real, id: "PO-13" } }),
      { code: "INVALID_INPUT" });
  });
});

test("cursors: position 1 passes, position 0 and a missing one are refused",
  async (t) => {
    const { service, inTenant } = await build(t, { dir: await tempDir(t) });
    await inTenant("t-acme", async () => {
      for (const ref of ["PO-14", "PO-15"]) await service.place(order(ref));
      const first = await service.list({ limit: 1 });
      assert.ok(first.next !== undefined);
      const real = decodeCursor(first.next);
      assert.equal(real.createdAtMs, 1);
      const second = await service.list({ limit: 1, cursor: real });
      assert.deepEqual(second.items.map((o) => o.ref), ["PO-15"]);
      const refused = { code: "INVALID_INPUT" };
      await assert.rejects(
        service.list({ limit: 1, cursor: { ...real, createdAtMs: 0 } }), refused);
      await assert.rejects(
        service.list({ limit: 1, cursor: { ...real, createdAtMs: 99 } }), refused);
    });
  });
