// file: examples/1.9/solutions/ex-measure.test.mts
// Run: node --test --test-timeout=5000 <file>
// The tests check counts and order, never durations: times vary by machine and run.
import assert from "node:assert/strict";
import { test } from "node:test";
import { measure } from "./ex-measure.mts";

test("runs warmup + samples times", () => {
  let calls = 0;
  measure(
    () => {
      calls += 1;
      return calls;
    },
    { warmup: 7, samples: 5 },
  );
  assert.equal(calls, 12);
});

test("min <= median <= max", () => {
  const result = measure(() => Math.sqrt(2), { warmup: 10, samples: 51 });
  assert.ok(result.min >= 0);
  assert.ok(result.min <= result.median);
  assert.ok(result.median <= result.max);
});

test("needs at least one sample", () => {
  assert.throws(() => measure(() => 1, { warmup: 0, samples: 0 }), RangeError);
});
