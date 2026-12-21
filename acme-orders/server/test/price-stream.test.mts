// file: acme-orders/server/test/price-stream.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { sku } from "acme-orders";
import type { PricingPolicy } from "acme-orders";
import { encodeOrders, toFrame } from "../src/codec/order-frame.mts";
import type { FrameOrder } from "../src/codec/order-frame.mts";
import { createPricePool } from "../src/workers/price-pool.mts";
import { priceStream } from "../src/stream/price-stream.mts";
import type { PricedOrder } from "../src/stream/price-stream.mts";

const policy: PricingPolicy = {
  currency: "EUR",
  promotions: [],
  shippingMinor: 500,
  freeShippingFromMinor: 5000,
};
const limit = { timeout: 30_000 }; // a hung pool fails its test after 30 s

const order = (i: number): FrameOrder => ({
  id: `o${i}`,
  currency: "EUR",
  lines: [{ sku: sku("MUG"), quantity: (i % 5) + 1, unitPriceMinor: 1250 }],
});
const orders = (count: number): FrameOrder[] =>
  Array.from({ length: count }, (_, i) => order(i));

test("streamed totals equal one pool.run, in order", limit, async () => {
  const pool = createPricePool({ policy, size: 2 });
  try {
    const all = orders(1_050); // 10 full batches and a partial one for flush
    const expected = await pool.run(all.map((o) => o.lines));
    const priced: PricedOrder[] = [];
    const sink = new Writable({
      objectMode: true,
      write(item: PricedOrder, _encoding, callback) {
        priced.push(item);
        callback();
      },
    });
    await pipeline(Readable.from(all), priceStream(pool, 100), sink);
    assert.deepEqual(priced.map((p) => p.id), all.map((o) => o.id));
    assert.deepEqual(priced.map((p) => p.totalMinor), Array.from(expected));
  } finally {
    await pool.close();
  }
});

test("a streamed run keeps the queue short; a loop does not", limit, async () => {
  const pool = createPricePool({ policy, size: 2 });
  try {
    let deepest = 0;
    const sink = new Writable({
      objectMode: true,
      write(_item, _encoding, callback) {
        deepest = Math.max(deepest, pool.stats().queued);
        callback();
      },
    });
    await pipeline(Readable.from(orders(2_000)), priceStream(pool, 100), sink);
    assert.ok(deepest <= 1, `deepest queue ${deepest}`);

    // Fifty submissions happen in one synchronous loop, before any worker answers.
    const jobs = 50;
    const answers: Promise<Float64Array>[] = [];
    for (let i = 0; i < jobs; i++) {
      answers.push(pool.runFrame(toFrame(encodeOrders(orders(10)))));
    }
    assert.equal(pool.stats().queued, jobs - pool.stats().size);
    await Promise.all(answers);
  } finally {
    await pool.close();
  }
});

test("a closed pool fails the stream and destroys both ends", limit, async () => {
  const pool = createPricePool({ policy, size: 2 });
  await pool.close();
  const stage = priceStream(pool, 10);
  const sink = new Writable({ objectMode: true, write: (_i, _e, done) => done() });
  await assert.rejects(
    pipeline(Readable.from(orders(25)), stage, sink),
    /pool is closed/,
  );
  assert.equal(stage.destroyed, true);
  assert.equal(sink.destroyed, true);
});
