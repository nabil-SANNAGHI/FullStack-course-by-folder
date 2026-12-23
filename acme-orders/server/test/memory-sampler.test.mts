// file: acme-orders/server/test/memory-sampler.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { setTimeout as sleep } from "node:timers/promises";
import {
  createMemorySampler,
  floorRising,
  growth,
  readMemory,
} from "../src/diag/memory-sampler.mts";
import type { MemorySample, Timer } from "../src/diag/memory-sampler.mts";

const limit = { timeout: 30_000 };
const MINUTE = 60_000;
const sample = (minute: number, heapUsed: number): MemorySample => ({
  at: minute * MINUTE,
  rss: 0,
  heapUsed,
  heapTotal: 0,
  external: 0,
});
const series = (...used: number[]): MemorySample[] => used.map((u, i) => sample(i, u));

// A timer that never fires by itself: the test calls tick() when it wants a sample.
function fakeTimer() {
  const timer = { unrefs: 0, cancels: 0, tick: (): void => {}, ms: 0 };
  const setTimer = (tick: () => void, ms: number): Timer => {
    timer.tick = tick;
    timer.ms = ms;
    return { unref: () => void timer.unrefs++, cancel: () => void timer.cancels++ };
  };
  return { timer, setTimer };
}

test("a ring of `capacity` samples on a timer that is unref'd", () => {
  const { timer, setTimer } = fakeTimer();
  let n = 0;
  const sampler = createMemorySampler({
    intervalMs: 5_000,
    capacity: 3,
    read: () => sample(0, ++n),
    setTimer,
  });
  assert.deepEqual(sampler.samples().map((s) => s.heapUsed), [1]); // one at once
  for (let i = 0; i < 4; i++) timer.tick();
  assert.deepEqual(sampler.samples().map((s) => s.heapUsed), [3, 4, 5]);
  assert.equal(sampler.latest()?.heapUsed, 5);
  assert.equal(timer.ms, 5_000);
  (sampler.samples() as MemorySample[]).length = 0; // a copy: the ring is not emptied
  assert.equal(sampler.samples().length, 3);
  assert.equal(timer.unrefs, 1);
  sampler.stop();
  assert.equal(timer.cancels, 1);
});

test("growth is the least-squares slope in bytes per minute", () => {
  assert.equal(growth(series(100, 1_100, 2_100)), 1_000);
  assert.equal(growth(series(0, 0, 0, 3_000)), 900); // not last minus first, 1,000
  assert.equal(growth(series(5_000, 4_000, 3_000)), -1_000);
  assert.equal(growth(series(100, 1_100)), 1_000); // two samples are enough
  assert.equal(growth(series(0, 1, 3)), 2); // 1.5 a minute, rounded
  assert.equal(growth(series(100)), 0);
  assert.equal(growth([sample(1, 1), sample(1, 9)]), 0); // no time passed
});

test("floorRising: a rising floor under a sawtooth, not a flat one", () => {
  const rising = series(10, 50, 12, 52, 14, 54, 16, 56, 18, 58, 20, 60);
  const flat = series(10, 50, 10, 50, 10, 50, 10, 50, 10, 50, 10, 50);
  assert.equal(floorRising(rising, 3), true);
  assert.equal(floorRising(flat, 3), false);
  assert.equal(floorRising(series(80, 70, 60, 50, 40, 30, 20, 10), 4), false);
  assert.equal(floorRising(series(1, 2, 3), 3), false); // fewer than two per window
  assert.equal(floorRising(series(1, 5, 2, 6, 3, 7), 3), true); // two per window
  // High peaks over a flat floor: the maximum rises, the floor does not.
  const peaks = series(10, 50, 10, 60, 10, 70, 10, 80, 10, 90, 10, 100);
  assert.equal(floorRising(peaks, 3), false);
  // 13 samples: the oldest is dropped and the newest counts (its window's floor falls).
  const falling = series(100, 10, 50, 12, 52, 14, 54, 16, 56, 18, 58, 20, 11);
  assert.equal(floorRising(falling, 3), false);
  // The first step is compared too: 30, then 10, then 12.
  assert.equal(floorRising(series(30, 60, 10, 60, 12, 60), 3), false);
  assert.equal(floorRising(rising, 1), false); // one window has nothing to compare
});

test("a real sampler: real numbers, no active timer, stops", limit, async (t) => {
  const active = (): number =>
    process.getActiveResourcesInfo().filter((name) => name === "Timeout").length;
  const before = active();
  const start = Date.now();
  const sampler = createMemorySampler({ intervalMs: 1, capacity: 1_000 });
  t.after(() => sampler.stop()); // an assertion below may fail before stop()
  assert.equal(active(), before); // an unref'd timer is not listed (observed)
  const first = sampler.latest() ?? assert.fail("a first sample at once");
  assert.ok(first.at >= start && first.at <= Date.now());
  assert.ok(first.heapUsed > 0 && first.heapUsed <= first.heapTotal);
  assert.ok(first.heapTotal < first.rss && first.external >= 0);
  assert.equal(readMemory().heapUsed > 0, true);
  while (sampler.samples().length < 3) await sleep(5); // bounded by the test's limit
  sampler.stop();
  const count = sampler.samples().length;
  await sleep(50);
  assert.equal(sampler.samples().length, count); // nothing is sampled after stop()
  assert.equal(active(), before);
});
