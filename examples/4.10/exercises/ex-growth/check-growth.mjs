// file: examples/4.10/exercises/ex-growth/check-growth.mjs
// Usage (repository root): node examples/4.10/exercises/ex-growth/check-growth.mjs
// Solution: SOLUTION=1, same command (checks examples/4.10/solutions/ex-growth).
import { finish, load, test } from "../harness.mjs";

const { growthPerMinute } = await load(import.meta.dirname, "growth.mts");
const MIB = 1_048_576;
// [seconds, MiB] pairs to samples
const series = (pairs) => pairs.map(([s, mib]) =>
  ({ at: 1_700_000_000_000 + s * 1_000, heapUsed: mib * MIB }));

const rising = series([[0, 50], [30, 60], [60, 70], [90, 80], [120, 90]]);
const sawtooth = series([[0, 40], [10, 60], [20, 41], [30, 61], [40, 42], [50, 62],
  [60, 50]]);
const falling = series([[0, 90], [60, 60]]);
const equalEnds = series([[0, 100], [30, 10], [60, 100]]);
const rate = growthPerMinute;

test("a steady climb: 10 MiB every 30 s is 20 MiB a minute", rate(rising) === 20 * MIB);
test("a sawtooth: the slope of all samples (7.5 MiB a minute), not the ends (10)",
  Math.abs(rate(sawtooth) - 7.5 * MIB) < 1);
test("a falling heap gives a negative number", rate(falling) === -30 * MIB);
test("equal first and last samples: slope 0; the first two alone: -180 MiB",
  rate(equalEnds) === 0 && rate(equalEnds.slice(0, 2)) === -180 * MIB);
test("fewer than 2 samples, or one instant: 0",
  rate([]) === 0 && rate(rising.slice(0, 1)) === 0 &&
  rate([rising[0], rising[0]]) === 0);
const pair = (ms) => rate([{ at: 0, heapUsed: 0 }, { at: ms, heapUsed: 1 }]);
test("rounded to a whole number: 1 byte in 7 s is 9, in 25 s is 2",
  pair(7_000) === 9 && pair(25_000) === 2);
test("the input is not changed", (() => {
  const copy = JSON.stringify(sawtooth);
  rate(sawtooth);
  return JSON.stringify(sawtooth) === copy;
})());
finish("a rise, a sawtooth, a fall, and the edge cases",
  "growthPerMinute: the least-squares slope in bytes per minute, a whole number");
