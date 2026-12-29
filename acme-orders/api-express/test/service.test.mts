// file: acme-orders/api-express/test/service.test.mts
// The service over the by-hand fake: no Express, no socket (Section 5.2.9).
import assert from "node:assert/strict";
import { test } from "node:test";
import { AppError } from "acme-orders";
import type { SupplierOrder } from "acme-orders";
import { decodeCursor } from "../../server/src/codec/cursor.mts";
import { createOrderService } from "../src/orders/service.mts";
import { createFakeRepository } from "./fake-repository.mts";

function order(ref: string): SupplierOrder {
  return {
    ref,
    tenantId: "t1",
    currency: "EUR",
    lines: [{ sku: "MUG", quantity: 1, unitPrice: "9.50" }],
  };
}

test("list pages through: the next cursor leads to the rest", async () => {
  const service = createOrderService(createFakeRepository(["A", "B", "C"].map(order)));
  const first = await service.list({ limit: 2 });
  assert.deepEqual(first.items.map((o) => o.ref), ["A", "B"]);
  assert.deepEqual(decodeCursor(first.next ?? ""), { createdAtMs: 2, id: "B" });
  const second = await service.list({ cursor: decodeCursor(first.next ?? ""), limit: 2 });
  assert.deepEqual(second.items.map((o) => o.ref), ["C"]);
  assert.equal("next" in second, false);
});

test("a cursor whose id is not the ref at its position is INVALID_INPUT", async () => {
  const repository = createFakeRepository(["A", "B", "C"].map(order));
  const service = createOrderService(repository);
  for (const cursor of [{ createdAtMs: 2, id: "A" }, { createdAtMs: 9, id: "B" },
    { createdAtMs: 0, id: "A" }]) {
    await assert.rejects(service.list({ cursor, limit: 2 }), (error: unknown) =>
      error instanceof AppError && error.code === "INVALID_INPUT"
      && error.message === "cursor does not match");
  }
  // the check reads one entry; the refused request never reads the page itself
  assert.equal(repository.calls.list, 3);
});

test("find returns the order, or undefined for an unknown ref", async () => {
  const service = createOrderService(createFakeRepository([order("A")]));
  assert.equal(service.find("A")?.ref, "A");
  assert.equal(service.find("Z"), undefined);
});
