// file: acme-orders/api-nest/test/order-repository.suite.mts
// The adapter contract suite: what every OrderRepository must do, written once and run
// against each adapter (order-repository.contract.test.mts). A test that passes on one
// adapter and fails on another has found a difference the port forgot to state.
import assert from "node:assert/strict";
import { createInterface } from "node:readline";
import { test } from "node:test";
import type { TestContext } from "node:test";
import type { SupplierOrder } from "acme-orders";
import type { OrderRepository, TenantSource } from "../src/data/order-repository.mts";
import { TenantNotResolvedError } from "../src/tenant/tenant-context.mts";
import { order } from "./helpers.mts";

export interface Fixture {
  readonly repository: OrderRepository;
}
// Builds an adapter that asks `tenant()` whose data this is, and removes what it made.
export type MakeFixture = (t: TestContext, tenant: TenantSource) => Promise<Fixture>;

const limit = { timeout: 30_000 };

export function describeOrderRepository(name: string, make: MakeFixture): void {
  async function setup(t: TestContext) {
    let current: string | undefined;
    const tenant = (): string => {
      if (current === undefined) throw new TenantNotResolvedError();
      return current;
    };
    const { repository } = await make(t, tenant);
    // One tenant at a time: the suite awaits each call before the next.
    const as = async <T,>(id: string | undefined, fn: () => Promise<T>): Promise<T> => {
      current = id;
      try {
        return await fn();
      } finally {
        current = undefined;
      }
    };
    return { repository, as };
  }
  const refs = (page: { items: readonly { order: SupplierOrder }[] }): string[] =>
    page.items.map((e) => e.order.ref);
  async function lines(repository: OrderRepository): Promise<string[]> {
    const found: string[] = [];
    for await (const text of createInterface({ input: repository.exportLines() })) {
      found.push(text);
    }
    return found;
  }

  test(`${name}: an order is stored and read back equal`, limit, async (t) => {
    const { repository, as } = await setup(t);
    const two = { ...order("PO-1"), lines: [
      { sku: "MUG", quantity: 2, unitPrice: "9.50" },
      { sku: "CUP", quantity: 1, unitPrice: "3" },
    ] };
    const noisy = { ...two, note: "not part of an order" }; // dropped, not stored
    await as("t-a", () => repository.put(noisy));
    assert.deepEqual(await as("t-a", () => repository.get("PO-1")), two);
    assert.equal(await as("t-a", () => repository.get("PO-2")), undefined);
  });

  test(`${name}: an update replaces the order and keeps its place`, limit, async (t) => {
    const { repository, as } = await setup(t);
    for (const ref of ["C", "A", "B"]) await as("t-a", () => repository.put(order(ref)));
    const before = await as("t-a", () => repository.list(0, 10));
    await as("t-a", () => repository.put({ ...order("A"), currency: "GBP" }));
    const page = await as("t-a", () => repository.list(0, 10));
    // first stored first, not alphabetical; an update changes neither order nor position
    assert.deepEqual(refs(page), ["C", "A", "B"]);
    assert.deepEqual(page.items.map((e) => e.position),
      before.items.map((e) => e.position));
    assert.equal(page.items[1]?.order.currency, "GBP");
  });

  test(`${name}: list pages by position and says when more remain`, limit, async (t) => {
    const { repository, as } = await setup(t);
    for (const ref of ["A", "B", "C"]) await as("t-a", () => repository.put(order(ref)));
    const exact = await as("t-a", () => repository.list(0, 3));
    assert.deepEqual([refs(exact), exact.more], [["A", "B", "C"], false]); // fills it
    const first = await as("t-a", () => repository.list(0, 2));
    assert.deepEqual([refs(first), first.more], [["A", "B"], true]);
    const [a, b] = first.items;
    assert.ok(a !== undefined && b !== undefined && a.position < b.position);
    const rest = await as("t-a", () => repository.list(b.position, 2));
    assert.deepEqual([refs(rest), rest.more], [["C"], false]);
    const at = await as("t-a", () => repository.list(b.position - 1, 1));
    assert.deepEqual(refs(at), ["B"]); // the entry after position - 1 is the one at it
  });

  test(`${name}: the same ref in two tenants is two orders`, limit, async (t) => {
    const { repository, as } = await setup(t);
    await as("t-a", () => repository.put({ ...order("PO-1"), currency: "EUR" }));
    await as("t-b", () => repository.put({ ...order("PO-1"), currency: "GBP" }));
    assert.equal((await as("t-a", () => repository.get("PO-1")))?.currency, "EUR");
    assert.equal((await as("t-b", () => repository.get("PO-1")))?.currency, "GBP");
    await as("t-a", () => repository.put(order("ONLY-A")));
    assert.equal(await as("t-b", () => repository.get("ONLY-A")), undefined);
  });

  test(`${name}: list and export hold only my orders, and are not empty`, limit,
    async (t) => {
      const { repository, as } = await setup(t);
      for (const ref of ["A-1", "A-2"]) await as("t-a", () => repository.put(order(ref)));
      await as("t-b", () => repository.put(order("B-1")));
      const mine = await as("t-b", () => repository.list(0, 10));
      assert.deepEqual(refs(mine), ["B-1"]);
      const exported = await as("t-a", () => lines(repository));
      assert.deepEqual(
        exported.map((l) => (JSON.parse(l) as { ref: string }).ref), ["A-1", "A-2"]);
    });

  test(`${name}: a tenant id that starts with another's is another tenant`, limit,
    async (t) => {
      const { repository, as } = await setup(t);
      await as("t-ab", () => repository.put(order("PO-5")));
      // a ref may hold the separator
      await as("t-a", () => repository.put(order("t-ab:PO-5")));
      assert.equal(await as("t-a", () => repository.get("PO-5")), undefined);
      assert.equal(await as("t-a", () => repository.get("b:PO-5")), undefined);
      assert.equal((await as("t-ab", () => repository.get("PO-5")))?.ref, "PO-5");
      const listA = await as("t-a", () => repository.list(0, 10));
      assert.deepEqual(refs(listA), ["t-ab:PO-5"]);
      const listAb = await as("t-ab", () => repository.list(0, 10));
      assert.deepEqual(refs(listAb), ["PO-5"]);
    });

  test(`${name}: putAll stores all of its orders, or none`, limit, async (t) => {
    const { repository, as } = await setup(t);
    const bad = { ...order("B"), lines: [{ sku: "X", quantity: 0, unitPrice: "1" }] };
    await assert.rejects(as("t-a", () => repository.putAll([order("A"), bad])),
      { code: "INVALID_INPUT", message: "the order is not valid" });
    assert.equal(await as("t-a", () => repository.get("A")), undefined);
    await as("t-a", () => repository.putAll([order("A"), order("B")]));
    assert.deepEqual(refs(await as("t-a", () => repository.list(0, 10))), ["A", "B"]);
  });

  test(`${name}: the export has one JSON line per order, the last line wins`, limit,
    async (t) => {
      const { repository, as } = await setup(t);
      await as("t-a", () => repository.put(order("A")));
      await as("t-a", () => repository.put(order("B")));
      await as("t-a", () => repository.put({ ...order("A"), currency: "GBP" }));
      const latest = new Map<string, SupplierOrder>();
      for (const text of await as("t-a", () => lines(repository))) {
        const row = JSON.parse(text) as SupplierOrder;
        latest.set(row.ref, row);
      }
      assert.deepEqual([...latest.keys()], ["A", "B"]);
      assert.equal(latest.get("A")?.currency, "GBP");
    });

  test(`${name}: outside a tenant every call fails closed`, limit, async (t) => {
    const { repository, as } = await setup(t);
    const closed = { name: "TenantNotResolvedError" };
    await assert.rejects(as(undefined, () => repository.get("A")), closed);
    await assert.rejects(as(undefined, () => repository.put(order("A"))), closed);
    await assert.rejects(as(undefined, () => repository.list(0, 1)), closed);
    assert.throws(() => repository.exportLines(), closed);
  });
}
