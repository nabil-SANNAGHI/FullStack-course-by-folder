// file: acme-orders/src/lib/paginate.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { orderId, tenantId } from "../domain/ids.mts";
import { OrderIndex } from "../orders/order-index.mts";
import { Order } from "../orders/order.mts";
import { pageAt, paginate } from "./paginate.mts";
import type { Page } from "./paginate.mts";

type Equal<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const orders = ["A-1", "A-2", "A-3", "A-4", "A-5"].map(
  (id) => new Order(orderId(id), tenantId("acme"), "USD"),
);

// A one-shot source that counts the orders pulled from it (Section 1.5.5).
function counted(items: readonly Order[]) {
  let pulled = 0;
  function* source(): Generator<Order, void, undefined> {
    for (const item of items) {
      pulled += 1;
      yield item;
    }
  }
  return { source: source(), pulled: () => pulled };
}

const idsOf = (items: readonly Order[]): string[] => items.map((o) => o.id);

test("the first page pulls exactly pageSize orders", () => {
  const { source, pulled } = counted(orders);
  const [first] = paginate(source, 2).take(1).toArray();
  assert.deepEqual(idsOf(first?.items ?? []), ["A-1", "A-2"]);
  assert.equal(pulled(), 2);
});

test("five orders make pages of 2, 2 and 1", () => {
  const pages = [...paginate(orders, 2)];
  assert.deepEqual(
    pages.map((page) => [page.number, page.items.length]),
    [[1, 2], [2, 2], [3, 1]],
  );
});

test("a bad page size throws at the call, not at the first next()", () => {
  assert.throws(() => paginate(orders, 0), {
    name: "RangeError",
    message: "pageSize must be an integer of at least 1, got 0",
  });
  assert.throws(() => paginate(orders, 1.5), RangeError);
  assert.throws(() => pageAt(orders, 0, 2), RangeError);
});

test("pageAt(source, 2, 2) returns the 3rd and 4th orders and pulls 4", () => {
  const { source, pulled } = counted(orders);
  const page = pageAt(source, 2, 2);
  assert.equal(page.number, 2);
  assert.deepEqual(idsOf(page.items), ["A-3", "A-4"]);
  assert.equal(pulled(), 4);
});

test("the index paginates, and its generator has the iterator helpers", () => {
  const index = new OrderIndex();
  for (const order of orders) index.add(order);
  const sizes = paginate(index, 2).map((page) => page.items.length).toArray();
  assert.deepEqual(sizes, [2, 2, 1]);
  const ids = index[Symbol.iterator]()
    .filter((order) => order.id !== "A-3")
    .map((order) => order.id)
    .toArray();
  assert.deepEqual(ids, ["A-1", "A-2", "A-4", "A-5"]);
});

// Section 1.11.9: paginate is generic, so strings work, and the type follows the input.
test("paginate works for any item type: strings give Page<string>", () => {
  const pages = [...paginate(["a", "b", "c"], 2)];
  const first: Page<string> | undefined = pages[0];
  assert.deepEqual(first?.items, ["a", "b"]);
  const exact: Equal<typeof pages, Page<string>[]> = true; // type test: harmless to run
  assert.equal(exact, true);
  assert.deepEqual(pageAt([10, 20, 30], 2, 2).items, [30]);
});
