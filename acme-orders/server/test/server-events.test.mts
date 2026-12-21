// file: acme-orders/server/test/server-events.test.mts
import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { SupplierOrder } from "acme-orders";
import { withContext } from "../src/context/request-context.mts";
import { ServerEvents, withEvents } from "../src/events/server-events.mts";
import type { OrderStored } from "../src/events/server-events.mts";
import { openOrderStore } from "../src/store/file-store.mts";

// A hung wait fails its test after 30 s instead of hanging npm test.
const limit = { timeout: 30_000 };

const order = (ref: string): SupplierOrder => ({
  ref,
  tenantId: "t1",
  currency: "EUR",
  lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
});

// Every test gets its own folder and removes it, even when an assertion fails.
async function inStore(
  body: (events: ServerEvents, store: ReturnType<typeof withEvents>) => Promise<void>,
): Promise<void> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "events-"));
  try {
    const events = new ServerEvents();
    await using store = withEvents(await openOrderStore(dir), events);
    await body(events, store);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test("listeners run in order, after the write, before put resolves", limit, async () => {
  await inStore(async (events, store) => {
    const seen: string[] = [];
    events.on("order.stored", (e) => seen.push(`second:${store.get(e.ref)?.ref}`));
    events.prependListener("order.stored", (e) => seen.push(`first:${e.ref}`));
    const pending = store.put(order("R1"));
    assert.deepEqual(seen, []); // the write is still running
    await pending;
    assert.deepEqual(seen, ["first:R1", "second:R1"]); // stored before it was heard
  });
});

test("a throwing listener does not fail the put", limit, async () => {
  await inStore(async (events, store) => {
    events.on("order.stored", () => {
      throw new Error("listener bug");
    });
    const heard = once(events, "error"); // before the put, as in Section 4.2.12
    await store.put(order("R1"));
    const [error] = await heard;
    assert.equal((error as Error).message, "listener bug");
    assert.equal(store.get("R1")?.ref, "R1");
    events.removeAllListeners("error");
    const warned = once(process, "warning"); // no 'error' listener: a warning
    await store.put(order("R2"));
    const [warning] = await warned;
    assert.equal((warning as Error).message, "listener bug");
    assert.equal(store.size, 2);
  });
});

test("'error' throws unheard; an async rejection reaches a listener", limit, async () => {
  const events = new ServerEvents();
  assert.throws(() => events.emit("error", new Error("nobody")), /nobody/);
  events.on("order.stored", async () => {
    throw new Error("late");
  });
  const heard = once(events, "error"); // before the emit
  events.emit("order.stored", { ref: "R1", requestId: undefined });
  const [error] = await heard;
  assert.equal((error as Error).message, "late");
});

test("a using subscription is gone after its block", limit, () => {
  const events = new ServerEvents();
  {
    using subscription = events.subscribe("order.stored", () => {});
    assert.ok(subscription);
    assert.equal(events.listenerCount("order.stored"), 1);
  }
  assert.equal(events.listenerCount("order.stored"), 0);
});

test("twenty concurrent puts each report their own request id", limit, async () => {
  await inStore(async (events, store) => {
    const heard = new Map<string, string | undefined>();
    events.on("order.stored", (e) => heard.set(e.ref, e.requestId));
    const ids = Array.from({ length: 20 }, (_, n) => n);
    await Promise.all(
      ids.map((n) =>
        withContext({ requestId: `req-${n}`, tenantId: "t1" }, () =>
          store.put(order(`R${n}`)),
        ),
      ),
    );
    assert.equal(heard.size, 20);
    for (const n of ids) assert.equal(heard.get(`R${n}`), `req-${n}`);
    assert.equal(store.size, 20);
  });
});

test("a put outside any request reports no request id", limit, async () => {
  await inStore(async (events, store) => {
    const got: OrderStored[] = [];
    events.on("order.stored", (e) => got.push(e));
    await store.put(order("R1"));
    assert.deepEqual(got, [{ ref: "R1", requestId: undefined }]);
  });
});

test("a failed put emits nothing; compact still works", limit, async () => {
  await inStore(async (events, store) => {
    await store.put(order("R1"));
    await store.put(order("R1")); // a second log line for the same ref
    assert.equal(store.logSize, 2);
    await store.compact();
    assert.equal(store.logSize, store.size); // superseded lines are gone
    const got: string[] = [];
    events.on("order.stored", (e) => got.push(e.ref));
    await store.close();
    await assert.rejects(store.put(order("R2")), /closed/);
    assert.deepEqual(got, []); // nothing was stored, so nothing is announced
  });
});
