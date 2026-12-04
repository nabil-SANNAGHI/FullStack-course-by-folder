// file: examples/1.9/solutions/ex-read-only-cache/read-only-view.test.mts
// Run: node --expose-gc --test --test-timeout=5000 <file>
import assert from "node:assert/strict";
import { test } from "node:test";
import { collect } from "./gc-helper.mts";
import { readOnlyHandler } from "./read-only-view.mts";

interface OrderView {
  readonly id: string;
  readonly lines: readonly { readonly sku: string; readonly quantity: number }[];
}

function makeView(): OrderView {
  const order: OrderView = { id: "A-1001", lines: [{ sku: "PEN", quantity: 2 }] };
  return new Proxy<OrderView>(order, readOnlyHandler);
}

test("repeated reads return the same nested proxy", () => {
  const view = makeView();
  assert.equal(view.lines, view.lines);
  assert.equal(view.lines[0], view.lines[0]);
});

test("writes are still refused", () => {
  const view = makeView();
  assert.throws(() => Reflect.set(view.lines, "length", 0), {
    name: "TypeError",
    message: "read-only view: cannot set length",
  });
});

// The order and its view exist only inside this function; the WeakRef watches the
// nested lines array, which the cache used as a key.
function readAndDrop(): WeakRef<object> {
  const order: OrderView = { id: "A-1002", lines: [{ sku: "INK", quantity: 1 }] };
  const view = new Proxy<OrderView>(order, readOnlyHandler);
  assert.equal(view.lines.length, 1); // this read puts order.lines in the cache
  return new WeakRef(order.lines);
}

test("the cache keeps no target alive", async () => {
  const probe = readAndDrop();
  await collect();
  assert.equal(probe.deref(), undefined);
});
