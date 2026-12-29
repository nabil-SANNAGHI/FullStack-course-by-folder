// file: acme-orders/api-express/test/repository.test.mts
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { test } from "node:test";
import type { SupplierOrder } from "acme-orders";
import type { OrderStore } from "../../server/src/store/file-store.mts";
import { storeRepository } from "../src/orders/repository.mts";

function order(ref: string, quantity = 1): SupplierOrder {
  return {
    ref,
    tenantId: "t1",
    currency: "EUR",
    lines: [{ sku: "MUG", quantity, unitPrice: "9.50" }],
  };
}

// The list reads only the log lines, so the store is never touched here.
const noStore = {} as OrderStore;

// A repository over a log: one NDJSON line per order, in the order given.
function over(...log: SupplierOrder[]) {
  const lines = log.map((o) => `${JSON.stringify(o)}\n`);
  return storeRepository(noStore, () => Readable.from(lines));
}

const refs = (page: { items: readonly { order: SupplierOrder }[] }) =>
  page.items.map((e) => e.order.ref);

test("a page holds limit orders, from position 1, and says more remain", async () => {
  const page = await over(order("A"), order("B"), order("C")).list(0, 2);
  assert.deepEqual(refs(page), ["A", "B"]);
  assert.deepEqual(page.items.map((e) => e.position), [1, 2]);
  assert.equal(page.more, true);
  const last = await over(order("A"), order("B"), order("C")).list(0, 3);
  assert.equal(last.more, false);
});

test("an update keeps its first position; a bad line is skipped", async () => {
  const lines = [order("A"), order("B"), { ref: "BAD" }, order("A", 5)]
    .map((row) => `${JSON.stringify(row)}\n`);
  const repository = storeRepository(noStore, () => Readable.from(lines));
  const page = await repository.list(0, 10);
  assert.deepEqual(refs(page), ["A", "B"]);
  assert.deepEqual(page.items.map((e) => e.position), [1, 2]);
  assert.equal(page.items[0]?.order.lines[0]?.quantity, 5);
});

test("afterPosition skips the orders up to and including that position", async () => {
  const page = await over(order("A"), order("B"), order("C")).list(1, 10);
  const seen = page.items.map((e) => [e.position, e.order.ref]);
  assert.deepEqual(seen, [[2, "B"], [3, "C"]]);
  assert.equal((await over(order("A")).list(1, 10)).items.length, 0);
});

test("an empty log is an empty page with nothing more", async () => {
  assert.deepEqual(await over().list(0, 5), { items: [], more: false });
});
