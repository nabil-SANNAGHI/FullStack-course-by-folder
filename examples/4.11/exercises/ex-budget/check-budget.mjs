// file: examples/4.11/exercises/ex-budget/check-budget.mjs
// Usage (repository root): node examples/4.11/exercises/ex-budget/check-budget.mjs
// Solution: SOLUTION=1, same command (checks examples/4.11/solutions/ex-budget).
import { finish, load, test } from "../harness.mjs";

const { budget } = await load(import.meta.dirname, "budget.mts");
const throwsRange = (...args) => {
  try {
    budget(...args);
    return false;
  } catch (error) {
    return error instanceof RangeError;
  }
};

test("30 s grace, 5 s preStop, 5 000 ms readiness: 14 999",
  budget(30, 5, 5_000) === 14_999);
test("no preStop: 19 999; a 60 s grace and 10 s preStop: 39 999",
  budget(30, 0, 5_000) === 19_999 && budget(60, 10, 5_000) === 39_999);
test("no readiness wait: the margin alone is taken off",
  budget(30, 0, 0) === 24_999);
test("fractions of a second are whole milliseconds: 16 s, 5 s, 5 000 ms is 999",
  budget(16, 5, 5_000) === 999 && budget(5.002, 0, 0) === 1 &&
  budget(8.002, 0, 0) === 3_001 && budget(30, 16.002, 0) === 8_997);
test("a fractional readiness: still the largest whole value strictly below",
  budget(30, 0, 5_000.5) === 19_999 && budget(30, 0, 0.5) === 24_999);
test("the nesting holds, and one millisecond more would break it", (() => {
  for (const grace of [8, 12, 30, 45, 90, 300]) {
    for (const pre of [0, 1, 5]) {
      for (const readiness of [0, 0.5, 1_000, 1_000.5, 5_000]) {
        if (grace * 1_000 - pre * 1_000 - readiness - 5_000 <= 1) continue;
        const r = budget(grace, pre, readiness);
        const fits = (t) => grace * 1_000 > pre * 1_000 + readiness + t + 5_000;
        if (!Number.isInteger(r) || !fits(r) || fits(r + 1)) return false;
      }
    }
  }
  return true;
})());
test("never above 600 000, the largest SHUTDOWN_TIMEOUT_MS",
  budget(1_000, 0, 0) === 600_000 && budget(605, 0, 0) === 599_999 &&
  budget(606, 0, 0) === 600_000);
test("RangeError when nothing of at least 1 ms fits",
  throwsRange(15, 5, 5_000) && throwsRange(5, 0, 0) && throwsRange(5.001, 0, 0) &&
  throwsRange(0, 0, 0));
test("RangeError for a negative or non-finite input",
  throwsRange(-30, 5, 5_000) && throwsRange(30, -1, 5_000) &&
  throwsRange(30, 5, -1) && throwsRange(Number.NaN, 5, 5_000) &&
  throwsRange(30, Number.NaN, 5_000) && throwsRange(30, 5, Number.NaN) &&
  throwsRange(Number.POSITIVE_INFINITY, 5, 5_000));
finish("the largest timeout that nests, capped, or a RangeError",
  "budget: grace - preStop - readiness - 5 000 ms margin - 1, within 1 to 600 000");
