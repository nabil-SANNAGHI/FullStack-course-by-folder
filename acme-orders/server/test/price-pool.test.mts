// file: acme-orders/server/test/price-pool.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import { createPricer, sku } from "acme-orders";
import type { PricedLine, PricingPolicy } from "acme-orders";
import { startLoopProbe } from "../src/loop-probe.mts";
import { createPricePool } from "../src/workers/price-pool.mts";
import type { PricePool } from "../src/workers/price-pool.mts";

const policy: PricingPolicy = {
  currency: "EUR",
  promotions: [],
  shippingMinor: 500,
  freeShippingFromMinor: 5000,
};
const flaky = new URL("./fixtures/flaky-worker.mts", import.meta.url);

const orders = (count: number): PricedLine[][] =>
  Array.from({ length: count }, (_, i) => [
    { sku: sku("MUG"), quantity: (i % 5) + 1, unitPriceMinor: 1250 },
  ]);
// The flaky worker's job is a name; this is the one cast, kept in one place.
const named = (job: string): PricedLine[][] => job as unknown as PricedLine[][];

// A hung pool fails its test after 30 s instead of hanging the whole run.
const limit = { timeout: 30_000 };

// Polls the pool's own state, at most 200 times, instead of sleeping a fixed time.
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

test("a pool prices like the in-thread pricer and returns a Float64Array",
  limit, async () => {
  const pool = createPricePool({ policy, size: 2 });
  await withPool(pool, async () => {
    const batch = orders(1_000);
    const price = createPricer(policy, { now: () => Date.now(), log: () => {} });
    const expected = batch.map((lines) => price(lines).total.amountMinor);
    const totals = await pool.run(batch);
    assert.ok(totals instanceof Float64Array);
    assert.deepEqual(Array.from(totals), expected);
  });
});

test("a bad line rejects one job and the worker serves the next", limit, async () => {
  const pool = createPricePool({ policy, size: 1 });
  await withPool(pool, async () => {
    const bad = [[{ sku: sku("MUG"), quantity: -1, unitPriceMinor: 1250 }]];
    await assert.rejects(pool.run(bad), { name: "RangeError" });
    const totals = await pool.run(orders(3));
    assert.equal(totals.length, 3);
    assert.equal(pool.stats().restarts, 0);
  });
});

test("a crash is replaced; with no restarts left the pool says so", limit, async () => {
  const pool = createPricePool({ policy, size: 1, workerUrl: flaky });
  await withPool(pool, async () => {
    await assert.rejects(pool.run(named("crash")), (error: Error) => {
      assert.equal(error.message, "pricing worker failed");
      assert.ok(error.cause instanceof TypeError);
      return true;
    });
    await until(() => pool.stats().restarts === 1);
    const limits = await pool.run(named("limits")); // the replacement answers
    assert.equal(limits.length, 1);
  });
  const last = createPricePool({ policy, size: 1, workerUrl: flaky, maxRestarts: 0 });
  await withPool(last, async () => {
    await assert.rejects(last.run(named("crash")), /pricing worker failed/);
    await until(() => last.stats().size === 0);
    await assert.rejects(last.run(orders(1)), /pool has no workers/);
  });
});

test("resourceLimits reach the worker thread", limit, async () => {
  const resourceLimits = { maxOldGenerationSizeMb: 48 };
  const pool = createPricePool({ policy, size: 1, workerUrl: flaky, resourceLimits });
  await withPool(pool, async () => {
    const [seen] = await pool.run(named("limits"));
    assert.equal(seen, 48);
  });
});

test("stats() shows the queue: five jobs, two workers", limit, async () => {
  const pool = createPricePool({ policy, size: 2 });
  await withPool(pool, async () => {
    const jobs = Promise.all([1, 2, 3, 4, 5].map(() => pool.run(orders(2_000))));
    // run() dispatches in the same tick, so this reads the state before any reply.
    const { busy, queued } = pool.stats();
    assert.deepEqual({ busy, queued }, { busy: 2, queued: 3 });
    await jobs;
    assert.equal(pool.stats().completed, 5);
    assert.equal(pool.stats().queued, 0);
  });
});

test("close() rejects waiting and running jobs and refuses new work", limit, async () => {
  const pool = createPricePool({ policy, size: 1 });
  // Both handlers are attached before close() causes the rejections (Section 1.6.4).
  const running = assert.rejects(pool.run(orders(100_000)), /pricing worker exited/);
  const waiting = assert.rejects(pool.run(orders(10)), /pool is closed/);
  await pool.close();
  await Promise.all([running, waiting]);
  assert.equal(pool.stats().size, 0);
  await assert.rejects(pool.run(orders(1)), /pool is closed/);
});

test("a pool leaves the loop free; the same work in place blocks it", limit, async () => {
  const batch = orders(60_000);
  const price = createPricer(policy, { now: () => Date.now(), log: () => {} });
  const probe = startLoopProbe(10);
  const pool = createPricePool({ policy, size: 2 });
  try {
    await pool.run(orders(10)); // warm-up: both workers are started before we measure
    await sleep(30); // sleep first: a window right after report() misses a block
    probe.report(); // (the reset trap, Section 4.1.8)
    await sleep(30);
    const t0 = performance.now();
    for (const lines of batch) price(lines);
    const blocked = performance.now() - t0;
    await sleep(10);
    const inPlace = probe.report();

    await sleep(30);
    probe.report();
    await sleep(30);
    const jobs: Promise<Float64Array>[] = [];
    for (let i = 0; i < batch.length; i += 5_000) {
      jobs.push(pool.run(batch.slice(i, i + 5_000)));
    }
    await Promise.all(jobs);
    await sleep(10);
    const pooled = probe.report();

    // A relative shape, not an absolute limit: the machine decides the milliseconds.
    assert.ok(inPlace.delayMaxMs >= 0.8 * blocked, `in place ${inPlace.delayMaxMs}`);
    assert.ok(pooled.delayMaxMs < blocked / 2, `pooled ${pooled.delayMaxMs}`);
  } finally {
    probe.stop();
    await pool.close();
  }
});
