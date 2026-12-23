// file: examples/4.11/exercises/ex-heap/check-heap.mjs
// Usage (repository root): node examples/4.11/exercises/ex-heap/check-heap.mjs
// Solution: SOLUTION=1, same command (checks examples/4.11/solutions/ex-heap).
import { finish, load, test } from "../harness.mjs";

const { heapFlagFor } = await load(import.meta.dirname, "heap-flag.mts");
const throwsRange = (...args) => {
  try {
    heapFlagFor(...args);
    return false;
  } catch (error) {
    return error instanceof RangeError;
  }
};

test("256 MiB, 2 workers, 64 MiB outside the heap: 96 each",
  heapFlagFor(256, 2, 64) === 96);
test("one process, nothing outside the heap: the whole limit",
  heapFlagFor(256, 1, 0) === 256 && heapFlagFor(1_024, 1, 100) === 924);
test("the limit is shared: 1 024 MiB, 4 processes, 100 outside is 231",
  heapFlagFor(1_024, 4, 100) === 231 && heapFlagFor(256, 3, 64) === 64);
test("rounded down, not to nearest: 100 MiB over 7 processes is 14",
  heapFlagFor(100, 7, 0) === 14 && heapFlagFor(100, 3, 10) === 30 &&
  heapFlagFor(101.9, 1, 0) === 101);
test("exactly 1 MiB left is allowed", heapFlagFor(65, 1, 64) === 1);
test("RangeError when nothing is left: 64 MiB limit, 64 outside",
  throwsRange(64, 1, 64) && throwsRange(64, 1, 100) && throwsRange(10, 20, 0));
test("RangeError for zero, negative or fractional processes",
  throwsRange(256, 0, 0) && throwsRange(256, -1, 0) && throwsRange(256, 1.5, 0) &&
  throwsRange(256, Number.NaN, 0));
test("RangeError for a negative or non-finite size",
  throwsRange(-256, 1, 0) && throwsRange(256, 1, -1) &&
  throwsRange(Number.NaN, 1, 0) && throwsRange(Number.POSITIVE_INFINITY, 1, 0) &&
  throwsRange(256, 1, Number.NaN));
finish("limit less non-heap, shared by the processes, or a RangeError",
  "heapFlagFor: floor((limit - nonHeap) / processes) MiB; RangeError below 1");
