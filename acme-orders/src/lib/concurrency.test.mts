// file: acme-orders/src/lib/concurrency.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { orderId, tenantId } from "../domain/ids.mts";
import { Order } from "../orders/order.mts";
import type { SupplierOrder } from "../orders/supplier-feed.mts";
import { mapWithLimit } from "./concurrency.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const refs = ["A-1001", "A-1002", "A-1003", "A-1004", "A-1005"];
const rows: SupplierOrder[] = refs.map((ref) => ({
  ref,
  tenantId: "acme",
  currency: "USD",
  lines: [],
}));

// An async source that counts the rows pulled from it.
function counted(items: readonly SupplierOrder[]) {
  let pulled = 0;
  async function* source(): AsyncGenerator<SupplierOrder, void, undefined> {
    for (const item of items) {
      pulled += 1;
      yield item;
    }
  }
  return { source: source(), pulled: () => pulled };
}

// One gate per ref: a promise the test settles from outside (Section 1.6.5).
function gates(): Map<string, PromiseWithResolvers<void>> {
  const map = new Map<string, PromiseWithResolvers<void>>();
  for (const ref of refs) map.set(ref, Promise.withResolvers<void>());
  return map;
}

const toOrder = (row: SupplierOrder): Order =>
  new Order(orderId(row.ref), tenantId("acme"), "USD");

test("a bad limit rejects with RangeError and pulls nothing", async () => {
  const { source, pulled } = counted(rows);
  await assert.rejects(mapWithLimit(source, 0, async (row) => toOrder(row)), RangeError);
  assert.equal(pulled(), 0);
});

test("at most `limit` calls in flight, results in input order", async () => {
  const started = gates(); // the worker resolves started[ref] when it begins
  const release = gates(); // and waits until the test resolves release[ref]
  let inFlight = 0;
  let peak = 0;
  const finished: string[] = [];
  const done = mapWithLimit(counted(rows).source, 2, async (row) => {
    inFlight += 1;
    peak = Math.max(peak, inFlight);
    started.get(row.ref)?.resolve();
    await release.get(row.ref)?.promise;
    inFlight -= 1;
    finished.push(row.ref);
    return toOrder(row);
  });
  const releaseOrder = ["A-1002", "A-1001", "A-1004", "A-1003", "A-1005"];
  for (const ref of releaseOrder) {
    await started.get(ref)?.promise; // wait until its call is running
    release.get(ref)?.resolve();
  }
  const results = await done;
  assert.deepEqual(finished, releaseOrder);
  assert.deepEqual(
    results.map((order) => order.id),
    refs,
  );
  assert.equal(peak, 2);
});

test("the first failure rejects the whole call and stops pulling", async () => {
  const { source, pulled } = counted(rows);
  const handled: string[] = [];
  const done = mapWithLimit(source, 1, async (row) => {
    handled.push(row.ref);
    if (row.ref === "A-1002") throw new Error("store down");
    return toOrder(row);
  });
  await assert.rejects(done, { message: "store down" });
  assert.deepEqual(handled, ["A-1001", "A-1002"]);
  assert.equal(pulled(), 3); // A-1003 was pulled, then dropped
});

// Section 1.11.9: T and R are inferred from the arguments: numbers in, strings out.
test("mapWithLimit works for any types: numbers in, strings out", async () => {
  async function* numbers(): AsyncGenerator<number, void, undefined> {
    yield* [1, 2, 3];
  }
  const labels = await mapWithLimit(numbers(), 2, async (n) => `n${n}`);
  assert.deepEqual(labels, ["n1", "n2", "n3"]);
  const exact: Equal<typeof labels, string[]> = true; // type test: harmless to run
  assert.equal(exact, true);
});
