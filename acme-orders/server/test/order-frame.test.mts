// file: acme-orders/server/test/order-frame.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { sku } from "acme-orders";
import {
  FrameError,
  MAX_BODY_BYTES,
  createFrameDecoder,
  decodeOrders,
  encodeOrder,
  encodeOrders,
  toFrame,
} from "../src/codec/order-frame.mts";
import type { FrameOrder } from "../src/codec/order-frame.mts";

const order = (id: string, quantity = 2): FrameOrder => ({
  id,
  currency: "EUR",
  lines: [
    { sku: sku("MUG"), quantity, unitPriceMinor: 1250 },
    { sku: sku("T\u00e9e-\u20ac"), quantity: 1, unitPriceMinor: 399 },
  ],
});
const ids = (orders: readonly FrameOrder[]): string[] => orders.map((o) => o.id);

test("a frame has the documented bytes", () => {
  // Written by hand from the layout table, before the encoder existed.
  // Empty order: body = 1 + 1 + 2 + 3 + 2 = 9 bytes.
  const empty = encodeOrder({ id: "o1", currency: "EUR", lines: [] });
  const head = "00000009" + "01" + "02" + "6f31" + "455552";
  assert.equal(empty.toString("hex"), head + "0000");
  // One line, sku "A", quantity 2, price 1250 = 0x4e2: body = 9 + 1 + 1 + 4 + 4 = 19.
  const one = { sku: sku("A"), quantity: 2, unitPriceMinor: 1250 };
  const frame = encodeOrder({ id: "o1", currency: "EUR", lines: [one] });
  const body = "0001" + "01" + "41" + "00000002" + "000004e2"; // count, then the line
  assert.equal(frame.toString("hex"), "00000013" + head.slice(8) + body);
});

test("encode then decode returns the same orders (text with non-ASCII)", () => {
  const orders = [order("o-1"), order("o-\u00e9\u20ac", 7)];
  const frame = encodeOrders(orders);
  const { orders: back, consumed } = decodeOrders(frame);
  assert.deepEqual(back, orders);
  assert.equal(consumed, frame.length);
  assert.equal(toFrame(frame).byteLength, frame.length); // exact: no copy needed
});

test("a partial frame waits and completes when the rest arrives", () => {
  const all = encodeOrders([order("a"), order("b")]);
  const decoder = createFrameDecoder();
  const seen: string[] = [];
  for (let i = 0; i < all.length; i += 5) {
    seen.push(...ids(decoder.push(all.subarray(i, i + 5))));
  }
  assert.deepEqual(seen, ["a", "b"]);
  assert.equal(decoder.pendingBytes(), 0);
  const nearly = decodeOrders(all.subarray(0, all.length - 1));
  assert.deepEqual(ids(nearly.orders), ["a"]); // the second frame is not complete
  assert.equal(decodeOrders(all.subarray(0, 3)).consumed, 0); // not even a header
  const held = createFrameDecoder();
  assert.deepEqual(held.push(all.subarray(0, 3)), []);
  assert.equal(held.pendingBytes(), 3); // kept, not decoded
  assert.deepEqual(ids(held.push(all.subarray(3, all.length - 1))), ["a"]);
  assert.ok(held.pendingBytes() > 0); // the second frame is one byte short
  assert.deepEqual(ids(held.push(all.subarray(all.length - 1))), ["b"]);
  assert.equal(held.pendingBytes(), 0);
});

test("a body shorter than its fields, or longer, is rejected", () => {
  const frame = Buffer.from(encodeOrder(order("x")));
  const short = Buffer.from(frame);
  short.writeUInt32BE(short.readUInt32BE(0) - 3, 0);
  assert.throws(() => decodeOrders(short.subarray(0, short.length - 3)), FrameError);
  const long = Buffer.concat([frame, Buffer.from([0, 0])]);
  long.writeUInt32BE(long.readUInt32BE(0) + 2, 0);
  assert.throws(() => decodeOrders(long), /bytes after its last line/);
});

test("an over-long length and out-of-range numbers are refused", () => {
  const header = Buffer.alloc(4);
  header.writeUInt32BE(MAX_BODY_BYTES + 1);
  assert.throws(() => decodeOrders(header), FrameError); // refused before waiting
  assert.throws(() => encodeOrder({ ...order("x"), currency: "eur" }), RangeError);
  const big = { sku: sku("A"), quantity: 2 ** 32, unitPriceMinor: 1 };
  const huge = { id: "x", currency: "EUR", lines: [big] };
  assert.throws(() => encodeOrder(huge), RangeError); // 2^32 does not fit a u32
  const nan = { sku: sku("A"), quantity: Number.NaN, unitPriceMinor: 1 };
  const half = { sku: sku("A"), quantity: 1, unitPriceMinor: 1.5 };
  const withLine = (line: typeof nan): FrameOrder => ({ ...order("x"), lines: [line] });
  assert.throws(() => encodeOrder(withLine(nan)), RangeError); // NaN
  assert.throws(() => encodeOrder(withLine(half)), /integers/);
  const decoder = createFrameDecoder(); // a failed decoder stays failed
  assert.throws(() => decoder.push(header), FrameError);
  assert.equal(decoder.pendingBytes(), 0);
  assert.throws(() => decoder.push(encodeOrder(order("late"))), FrameError);
});

test("decoding works on a view that does not start at offset 0", () => {
  const frame = encodeOrder(order("view"));
  const padded = new Uint8Array(frame.length + 7);
  padded.set(frame, 7);
  assert.deepEqual(ids(decodeOrders(padded.subarray(7)).orders), ["view"]);
  const window = Buffer.from(padded.buffer, 7, frame.length);
  assert.equal(toFrame(window).byteLength, frame.length); // copied out of the window
});
