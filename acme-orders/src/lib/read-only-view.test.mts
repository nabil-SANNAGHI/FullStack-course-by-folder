// file: acme-orders/src/lib/read-only-view.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { readOnlyHandler } from "./read-only-view.mts";

interface Settings {
  currency: string;
  shipping: { feeMinor: number };
}

function setup() {
  const target: Settings = { currency: "EUR", shipping: { feeMinor: 495 } };
  // the type argument tells TypeScript what the proxy looks like (Section 1.11.3)
  return { target, view: new Proxy<Settings>(target, readOnlyHandler) };
}

test("reads pass through, nested ones too, each time as a new proxy", () => {
  const { view } = setup();
  assert.equal(view.shipping.feeMinor, 495);
  assert.deepEqual(Object.keys(view), ["currency", "shipping"]);
  assert.notEqual(view.shipping, view.shipping); // no cache
});

test("every kind of write is refused, at any depth", () => {
  const { target, view } = setup();
  assert.throws(() => {
    view.shipping.feeMinor = 0;
  }, { message: "read-only view: cannot set feeMinor" });
  assert.throws(() => Reflect.deleteProperty(view, "currency"), TypeError);
  assert.throws(() => Object.setPrototypeOf(view, null), TypeError);
  assert.throws(() => Object.freeze(view), {
    message: "read-only view: cannot prevent extensions",
  });
  assert.deepEqual(target, { currency: "EUR", shipping: { feeMinor: 495 } });
  assert.equal(Object.isExtensible(target), true); // can still get new properties
});

test("unlike a frozen object, the owner can still change the target", () => {
  const { target, view } = setup();
  target.shipping.feeMinor = 0;
  assert.equal(view.shipping.feeMinor, 0);
});
