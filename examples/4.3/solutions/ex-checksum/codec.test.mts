// file: examples/4.3/solutions/ex-checksum/codec.test.mts
import { test } from "node:test";
import assert from "node:assert/strict";
import { decode, encode } from "./codec.mts";
import type { Order } from "./codec.mts";

const order: Order = {
  id: "A-1",
  lines: [{ sku: "KB", quantity: 2, unitPriceMinor: 4999 }],
};

test("round trip", () => {
  assert.deepEqual(decode(encode(order)).orders, [order]);
});

test("bytes of an empty order", () => {
  const hex = encode({ id: "A-1", lines: [] }).toString("hex");
  assert.equal(hex, "0000000b" + "01" + "03" + "412d31" + "0000" + "000000a3");
});

test("an incomplete frame waits", () => {
  const bytes = encode(order);
  const half = decode(bytes.subarray(0, bytes.length - 1));
  assert.deepEqual(half, { orders: [], consumed: 0 });
});

test("a flipped bit is rejected", () => {
  const bytes = encode(order);
  bytes[8] = (bytes[8] ?? 0) ^ 0x01; // inside the id
  assert.throws(() => decode(bytes), { name: "FrameError", message: /checksum/ });
});
