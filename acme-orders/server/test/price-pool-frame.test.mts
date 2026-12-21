// file: acme-orders/server/test/price-pool-frame.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { sku } from "acme-orders";
import type { PricedLine, PricingPolicy } from "acme-orders";
import { encodeOrders, toFrame } from "../src/codec/order-frame.mts";
import type { FrameOrder } from "../src/codec/order-frame.mts";
import { createPricePool } from "../src/workers/price-pool.mts";
import type { PricePool } from "../src/workers/price-pool.mts";

const policy: PricingPolicy = {
  currency: "EUR",
  promotions: [],
  shippingMinor: 500,
  freeShippingFromMinor: 5000,
};
const flaky = new URL("./fixtures/flaky-worker.mts", import.meta.url);
const limit = { timeout: 30_000 }; // a hung pool fails its test after 30 s

const lines = (count: number): PricedLine[][] =>
  Array.from({ length: count }, (_, i) => [
    { sku: sku("MUG"), quantity: (i % 5) + 1, unitPriceMinor: 1250 },
  ]);
const frameOf = (batch: readonly (readonly PricedLine[])[]): ArrayBuffer => {
  const make = (l: readonly PricedLine[], i: number): FrameOrder =>
    ({ id: `o${i}`, currency: "EUR", lines: l });
  const orders = batch.map(make);
  return toFrame(encodeOrders(orders)); // exact size, so no copy: the pool can take it
};

async function until(done: () => boolean): Promise<void> {
  for (let i = 0; i < 200 && !done(); i += 1) await sleep(10);
  assert.ok(done(), "the pool did not reach the expected state");
}

async function withPool(pool: PricePool, body: () => Promise<void>): Promise<void> {
  try {
    await body();
  } finally {
    await pool.close();
  }
}

test("runFrame prices like run, and the pool takes the frame", limit, async () => {
  const pool = createPricePool({ policy, size: 1 });
  await withPool(pool, async () => {
    const batch = lines(500);
    const expected = await pool.run(batch);
    const first = frameOf(batch);
    const second = frameOf(batch);
    assert.equal(first.detached, false);
    const a = pool.runFrame(first); // sent at once
    const b = pool.runFrame(second); // the only worker is busy: this one waits
    assert.equal(first.detached, true);
    assert.equal(first.byteLength, 0);
    assert.equal(second.detached, false); // still ours until it is sent
    assert.deepEqual(Array.from(await a), Array.from(expected));
    assert.deepEqual(Array.from(await b), Array.from(expected));
    assert.equal(second.detached, true);
  });
});

test("a pooled buffer is refused for one job; the pool lives", limit, async () => {
  const pool = createPricePool({ policy, size: 1 });
  await withPool(pool, async () => {
    const pooled = Buffer.from("hello"); // small: it lives in the shared slab
    const slab = pooled.buffer;
    assert.ok(slab instanceof ArrayBuffer && slab.byteLength > pooled.length);
    const ok = pool.runFrame(frameOf(lines(3))); // busy, so the next two wait
    const refused = assert.rejects(pool.runFrame(slab), /job could not be sent/);
    const after = pool.runFrame(frameOf(lines(4)));
    assert.equal((await ok).length, 3);
    await refused;
    assert.equal((await after).length, 4); // the freed slot went on to the next job
    const spent = frameOf(lines(1));
    await pool.runFrame(spent);
    await assert.rejects(pool.runFrame(spent), TypeError); // detached: refused up front
  });
});

test("a damaged frame rejects one job; a crash is replaced", limit, async () => {
  const pool = createPricePool({ policy, size: 1 });
  await withPool(pool, async () => {
    const frame = encodeOrders([{ id: "x", currency: "EUR", lines: [] }]);
    frame.writeUInt32BE(frame.readUInt32BE(0) - 1, 0); // the body now ends early
    await assert.rejects(pool.runFrame(toFrame(frame)), { name: "FrameError" });
    assert.equal((await pool.runFrame(frameOf(lines(2)))).length, 2);
    assert.equal(pool.stats().restarts, 0);
  });
  const fragile = createPricePool({ policy, size: 1, workerUrl: flaky });
  await withPool(fragile, async () => {
    const crash = Uint8Array.of(0xff).buffer;
    await assert.rejects(fragile.runFrame(crash), /pricing worker failed/);
    await until(() => fragile.stats().restarts === 1);
    const probe = frameOf(lines(1));
    const size = probe.byteLength; // read it before the transfer empties it
    const [seen] = await fragile.runFrame(probe);
    assert.equal(seen, size); // the replacement answers
  });
});
