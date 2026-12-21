// file: acme-orders/server/test/frame-stream.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { sku } from "acme-orders";
import { FrameError, encodeOrder } from "../src/codec/order-frame.mts";
import type { FrameOrder } from "../src/codec/order-frame.mts";
import { frameDecoder, frameEncoder } from "../src/stream/frame-stream.mts";

const order = (id: string, code: string): FrameOrder => ({
  id,
  currency: "EUR",
  lines: [{ sku: sku(code), quantity: 2, unitPriceMinor: 1250 }],
});

// An objectMode sink that keeps every order it is given.
function collector(): { sink: Writable; items: unknown[] } {
  const items: unknown[] = [];
  const sink = new Writable({
    objectMode: true,
    write(item, _encoding, callback) {
      items.push(item);
      callback();
    },
  });
  return { sink, items };
}

async function decode(pieces: Uint8Array[]): Promise<unknown[]> {
  const { sink, items } = collector();
  await pipeline(Readable.from(pieces, { objectMode: false }), frameDecoder(), sink);
  return items;
}

test("the decoder gives the same orders for any way of cutting the bytes", async () => {
  const orders = [
    order("ord_1", "PEN"),
    order("ord_café", "MUG"),
    order("o3", "MUG€"),
  ];
  const bytes = Buffer.concat(orders.map(encodeOrder));
  assert.deepEqual(await decode([bytes]), orders);
  for (let cut = 0; cut <= bytes.length; cut++) {
    const pieces = [bytes.subarray(0, cut), bytes.subarray(cut)];
    assert.deepEqual(await decode(pieces), orders, `cut at ${cut}`);
  }
  const singles = Array.from(bytes, (byte) => Buffer.from([byte]));
  assert.deepEqual(await decode(singles), orders);
});

test("1,000 orders survive the encoder and the decoder", async () => {
  const orders = Array.from({ length: 1_000 }, (_, i) => order(`o${i}`, "PEN"));
  const { sink, items } = collector();
  await pipeline(Readable.from(orders), frameEncoder(), frameDecoder(), sink);
  assert.deepEqual(items, orders);
});

test("a bad header fails the stream and destroys every stage", async () => {
  const decoder = frameDecoder();
  const { sink } = collector();
  const bad = Readable.from([Buffer.from([0xff, 0xff, 0xff, 0xff])]);
  await assert.rejects(pipeline(bad, decoder, sink), FrameError);
  assert.equal(decoder.destroyed, true);
  assert.equal(sink.destroyed, true);
});

test("input that ends inside a frame is an error, not a quiet stop", async () => {
  const bytes = encodeOrder(order("ord_1", "PEN"));
  const short = bytes.subarray(0, bytes.length - 1);
  await assert.rejects(decode([short]), /ended inside a frame/);
});

test("orders decoded before a bad header in the same chunk are lost", async () => {
  const good = encodeOrder(order("ord_1", "PEN"));
  const chunk = Buffer.concat([good, Buffer.from([0xff, 0xff, 0xff, 0xff])]);
  const { sink, items } = collector();
  await assert.rejects(
    pipeline(Readable.from([chunk]), frameDecoder(), sink),
    FrameError,
  );
  assert.equal(items.length, 0); // the decoder threw before it returned the good one
});
