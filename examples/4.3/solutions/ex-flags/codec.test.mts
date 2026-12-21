// file: examples/4.3/solutions/ex-flags/codec.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { decode, encode } from "./codec.mts";
import type { Order } from "./codec.mts";

const order: Order = {
  id: "A-1",
  flags: 5,
  lines: [{ sku: "KB", quantity: 2, unitPriceMinor: 4999 }],
};

test("round trip", () => {
  assert.deepEqual(decode(encode(order)).orders, [order]);
});

test("bytes of an empty order", () => {
  const hex = encode({ id: "A-1", flags: 5, lines: [] }).toString("hex");
  assert.equal(hex, "00000008" + "01" + "05" + "03" + "412d31" + "0000");
});

test("an incomplete frame waits", () => {
  const bytes = encode(order);
  const half = decode(bytes.subarray(0, bytes.length - 1));
  assert.deepEqual(half, { orders: [], consumed: 0 });
});

test("flags survive the round trip", () => {
  const [back] = decode(encode({ ...order, flags: 0xff })).orders;
  assert.equal(back?.flags, 0xff);
});

test("flags above 255 are refused", () => {
  assert.throws(() => encode({ ...order, flags: 256 }), RangeError);
});
