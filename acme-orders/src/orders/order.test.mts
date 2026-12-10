// file: acme-orders/src/orders/order.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { orderId, sku, tenantId } from "../domain/ids.mts";
import { Order } from "./order.mts";

const mugs = { sku: sku("MUG"), quantity: 3, unitPriceMinor: 2000 };

function draftWithMugs(): Order {
  const order = new Order(orderId("A-1001"), tenantId("acme"), "USD");
  order.addLine(mugs);
  return order;
}

test("a new order is a draft whose only own keys are id, tenantId and currency", () => {
  const order = new Order(orderId("A-1001"), tenantId("acme"), "USD");
  assert.equal(order.status, "draft");
  assert.deepEqual(Object.keys(order), ["id", "tenantId", "currency"]);
});

test("3 x 2000 gives 6000; lines returns a new array on every read", () => {
  const order = draftWithMugs();
  assert.equal(order.subtotalMinor, 6000);
  assert.notEqual(order.lines, order.lines); // two reads, two arrays
  assert.deepEqual(order.lines, [mugs]);
});

test("a bad quantity or price throws RangeError and changes nothing", () => {
  const order = draftWithMugs();
  assert.throws(() => order.addLine({ ...mugs, quantity: 0 }), RangeError);
  assert.throws(() => order.addLine({ ...mugs, unitPriceMinor: -1 }), RangeError);
  assert.equal(order.subtotalMinor, 6000);
});

test("a placed order takes no lines; an empty order cannot be placed", () => {
  const order = draftWithMugs();
  order.place();
  assert.equal(order.status, "placed");
  // an object as the second argument: the thrown error must have this message
  assert.throws(() => order.addLine(mugs), {
    message: "cannot add a line: order A-1001 is placed",
  });
  assert.throws(() => new Order(orderId("A-1002"), tenantId("acme"), "USD").place(), {
    message: "order A-1002 has no lines",
  });
});

test("cancel twice is the same as once; a cancelled order cannot be placed", () => {
  const order = draftWithMugs();
  order.cancel();
  order.cancel();
  assert.equal(order.status, "cancelled");
  assert.throws(() => order.place(), {
    message: "cannot place: order A-1001 is cancelled",
  });
});

test("line number MAX_LINES + 1 throws RangeError", () => {
  const order = new Order(orderId("A-1001"), tenantId("acme"), "USD");
  for (let i = 0; i < Order.MAX_LINES; i += 1) {
    order.addLine({ sku: sku(`SKU-${i}`), quantity: 1, unitPriceMinor: 100 });
  }
  assert.throws(() => order.addLine(mugs), RangeError);
  assert.equal(order.lines.length, 50);
});

test("subtotal is Money in the order's currency; a bad code throws", () => {
  const order = new Order(orderId("A-1003"), tenantId("acme"), "JPY");
  order.addLine({ sku: sku("MUG"), quantity: 2, unitPriceMinor: 1500 }); // 1,500 yen each
  assert.deepEqual(order.subtotal, { amountMinor: 3000, currency: "JPY" });
  assert.equal(order.snapshot().currency, "JPY");
  assert.throws(() => new Order(orderId("A-1004"), tenantId("acme"), "US"), RangeError);
});

test("ship moves a placed order to shipped; state and status agree", () => {
  const order = draftWithMugs();
  order.place();
  order.ship("TRK-9");
  assert.equal(order.status, "shipped");
  assert.deepEqual(order.state, {
    status: "shipped",
    id: orderId("A-1001"),
    trackingNumber: "TRK-9",
  });
  assert.equal(order.snapshot().status, order.state.status);
});

test("a shipped order cannot be cancelled or take lines; a draft cannot ship", () => {
  const order = draftWithMugs();
  assert.throws(() => order.ship("TRK-9"), {
    message: "cannot ship: order A-1001 is draft",
  });
  order.place();
  order.ship("TRK-9");
  assert.throws(() => order.cancel(), {
    name: "ValidationError",
    message: "cannot cancel: order A-1001 is shipped",
  });
  assert.throws(() => order.addLine(mugs), {
    message: "cannot add a line: order A-1001 is shipped",
  });
});

test("cancel keeps the reason of the first call", () => {
  const order = draftWithMugs();
  order.cancel("customer asked");
  order.cancel("too late");
  assert.deepEqual(order.state, {
    status: "cancelled",
    id: orderId("A-1001"),
    reason: "customer asked",
  });
});
