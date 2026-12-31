// file: examples/5.7/order-contract.mts
// The adapter contract suite: what every OrderRepository must do, written once and run
// against each adapter. A case that passes on one adapter and fails on another has found
// a difference the port forgot to state.
import assert from "node:assert/strict";
import { createInterface } from "node:readline";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { makeOrder } from "./order-cut.mts";
import type { SupplierOrder } from "./order-cut.mts";
import type { OrderRepository } from "./order-repository.mts";

// Builds an adapter that asks tenant() whose data this is; removes what it made.
export type Make = (t: TestContext, tenant: () => string) => Promise<OrderRepository>;

export function describeOrderRepository(name: string, make: Make): void {
  async function setup(t: TestContext) {
    let current: string | undefined;
    const tenant = (): string => {
      if (current === undefined) throw new Error("no tenant resolved");
      return current;
    };
    const repo = await make(t, tenant);
    const as = async <T,>(id: string | undefined, run: () => Promise<T>): Promise<T> => {
      current = id; // one tenant at a time: each call is awaited
      try { return await run(); } finally { current = undefined; }
    };
    return { repo, as };
  }
  const refs = (p: { items: readonly { order: SupplierOrder }[] }): string[] =>
    p.items.map((e) => e.order.ref);
  const lines = async (repo: OrderRepository): Promise<SupplierOrder[]> => {
    const found: SupplierOrder[] = [];
    for await (const text of createInterface({ input: repo.exportLines() })) {
      found.push(JSON.parse(text) as SupplierOrder);
    }
    return found;
  };
  const fill = async (repo: OrderRepository, as: Awaited<ReturnType<typeof setup>>["as"],
    id: string, list: string[]): Promise<void> => {
    for (const ref of list) await as(id, () => repo.put(makeOrder(ref)));
  };

  test(`${name}: an order is stored and read back equal`, async (t) => {
    const { repo, as } = await setup(t);
    const two = { ...makeOrder("PO-1"), lines: [
      { sku: "MUG", quantity: 2, unitPrice: "9.50" },
      { sku: "CUP", quantity: 1, unitPrice: "3" }] };
    await as("t-a", () => repo.put(two));
    assert.deepEqual(await as("t-a", () => repo.get("PO-1")), two);
    assert.equal(await as("t-a", () => repo.get("PO-2")), undefined);
  });

  test(`${name}: an update replaces the order and keeps its place`, async (t) => {
    const { repo, as } = await setup(t);
    await fill(repo, as, "t-a", ["C", "A", "B"]);
    const before = await as("t-a", () => repo.list(0, 10));
    await as("t-a", () => repo.put({ ...makeOrder("A"), currency: "GBP" }));
    const page = await as("t-a", () => repo.list(0, 10));
    assert.deepEqual(refs(page), ["C", "A", "B"]); // first stored first, not sorted
    assert.deepEqual(page.items.map((e) => e.position),
      before.items.map((e) => e.position));
    assert.equal(page.items[1]?.order.currency, "GBP");
  });

  test(`${name}: list pages by position and says when more remain`, async (t) => {
    const { repo, as } = await setup(t);
    await fill(repo, as, "t-a", ["A", "B", "C"]);
    const first = await as("t-a", () => repo.list(0, 2));
    assert.deepEqual([refs(first), first.more], [["A", "B"], true]);
    const [a, b] = first.items;
    assert.ok(a !== undefined && b !== undefined && a.position < b.position);
    const rest = await as("t-a", () => repo.list(b.position, 2));
    assert.deepEqual([refs(rest), rest.more], [["C"], false]);
  });

  test(`${name}: a page that is exactly full says more: false`, async (t) => {
    const { repo, as } = await setup(t);
    await fill(repo, as, "t-a", ["A", "B", "C"]);
    const exact = await as("t-a", () => repo.list(0, 3));
    assert.deepEqual([refs(exact), exact.more], [["A", "B", "C"], false]);
  });

  test(`${name}: the export has one line per order, the last line wins`, async (t) => {
    const { repo, as } = await setup(t);
    await fill(repo, as, "t-a", ["A", "B"]);
    await as("t-a", () => repo.put({ ...makeOrder("A"), currency: "GBP" }));
    const latest = new Map<string, SupplierOrder>();
    for (const row of await as("t-a", () => lines(repo))) latest.set(row.ref, row);
    assert.deepEqual([...latest.keys()], ["A", "B"]);
    assert.equal(latest.get("A")?.currency, "GBP");
  });

  test(`${name}: the same ref in two tenants is two orders`, async (t) => {
    const { repo, as } = await setup(t);
    await as("t-a", () => repo.put({ ...makeOrder("PO-1"), currency: "EUR" }));
    await as("t-b", () => repo.put({ ...makeOrder("PO-1"), currency: "GBP" }));
    assert.equal((await as("t-a", () => repo.get("PO-1")))?.currency, "EUR");
    assert.equal((await as("t-b", () => repo.get("PO-1")))?.currency, "GBP");
    await fill(repo, as, "t-a", ["ONLY-A"]);
    assert.equal(await as("t-b", () => repo.get("ONLY-A")), undefined);
    // not empty: a loop over an empty list would pass
    assert.deepEqual(refs(await as("t-b", () => repo.list(0, 10))), ["PO-1"]);
    assert.deepEqual((await as("t-b", () => lines(repo))).map((o) => o.ref), ["PO-1"]);
  });

  test(`${name}: a tenant id that starts with another's is another`, async (t) => {
    const { repo, as } = await setup(t);
    await fill(repo, as, "t-ab", ["PO-5"]);
    await fill(repo, as, "t-a", ["t-ab:PO-5"]); // a ref may hold the separator
    assert.equal(await as("t-a", () => repo.get("PO-5")), undefined);
    assert.deepEqual(refs(await as("t-a", () => repo.list(0, 10))), ["t-ab:PO-5"]);
    assert.equal((await as("t-ab", () => repo.get("PO-5")))?.ref, "PO-5");
    assert.deepEqual(refs(await as("t-ab", () => repo.list(0, 10))), ["PO-5"]);
  });

  test(`${name}: outside a tenant every call fails closed`, async (t) => {
    const { repo, as } = await setup(t);
    const closed = { message: "no tenant resolved" };
    await assert.rejects(as(undefined, () => repo.get("A")), closed);
    await assert.rejects(as(undefined, () => repo.put(makeOrder("A"))), closed);
    await assert.rejects(as(undefined, () => repo.list(0, 1)), closed);
    assert.throws(() => repo.exportLines(), closed);
  });

  test(`${name}: putAll stores all of its orders, or none`, async (t) => {
    const { repo, as } = await setup(t);
    const bad = makeOrder(""); // an empty ref breaks a rule of every adapter
    await assert.rejects(as("t-a", () => repo.putAll([makeOrder("A"), bad])));
    assert.equal(await as("t-a", () => repo.get("A")), undefined);
    await as("t-a", () => repo.putAll([makeOrder("A"), makeOrder("B")]));
    assert.deepEqual(refs(await as("t-a", () => repo.list(0, 10))), ["A", "B"]);
  });
}
