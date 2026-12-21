// file: examples/4.3/solutions/ex-u64/codec.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { decode, encode } from "./codec.mts";
import type { Order } from "./codec.mts";

const order: Order = {
  id: "A-1",
  lines: [{ sku: "KB", quantity: 2, unitPriceMinor: 4999n }],
};

test("round trip", () => {
  assert.deepEqual(decode(encode(order)).orders, [order]);
});

test("bytes of an empty order", () => {
  const hex = encode({ id: "A-1", lines: [] }).toString("hex");
  assert.equal(hex, "00000007" + "01" + "03" + "412d31" + "0000");
});

test("an incomplete frame waits", () => {
  const bytes = encode(order);
  const half = decode(bytes.subarray(0, bytes.length - 1));
  assert.deepEqual(half, { orders: [], consumed: 0 });
});

const withPrice = (unitPriceMinor: bigint): Order => ({
  id: "A-2",
  lines: [{ sku: "X", quantity: 1, unitPriceMinor }],
});

test("a price above 2 ** 53 stays exact", () => {
  const big = withPrice(2n ** 63n + 5n);
  assert.deepEqual(decode(encode(big)).orders, [big]);
});

test("a price of 2 ** 64 is refused", () => {
  assert.throws(() => encode(withPrice(2n ** 64n)), RangeError);
});
