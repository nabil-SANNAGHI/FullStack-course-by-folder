// file: acme-orders/src/orders/run-plugin.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { orderId, sku, tenantId } from "../domain/ids.mts";
import { Order, runPlugin } from "./order.mts";

function draftWithMugs(): Order {
  const order = new Order(orderId("A-1001"), tenantId("acme"), "USD");
  order.addLine({ sku: sku("MUG"), quantity: 3, unitPriceMinor: 2000 });
  return order;
}

test("a plugin reads the whole snapshot through the view", () => {
  const order = draftWithMugs();
  const messages = runPlugin(order, (view) => {
    assert.equal(JSON.stringify(view), JSON.stringify(order.snapshot()));
    return view.subtotalMinor >= 5000 ? ["large order"] : [];
  });
  assert.deepEqual(messages, ["large order"]);
});

test("writes through the view are refused and the order is unchanged", () => {
  const order = draftWithMugs();
  const before = JSON.stringify(order.snapshot());
  runPlugin(order, (view) => {
    // Reflect.set: the write a JavaScript plugin would make, without the readonly check
    assert.throws(() => Reflect.set(view, "status", "placed"), {
      message: "read-only view: cannot set status",
    });
    const firstLine = view.lines[0]; // possibly undefined to TypeScript (Section 1.12.2)
    if (firstLine === undefined) {
      assert.fail("expected a line"); // fails the test; code after it never runs
    }
    assert.throws(() => Reflect.set(firstLine, "quantity", 0), {
      message: "read-only view: cannot set quantity",
    });
    assert.throws(() => Reflect.deleteProperty(view, "lines"), {
      message: "read-only view: cannot delete lines",
    });
    return [];
  });
  assert.equal(JSON.stringify(order.snapshot()), before);
});
