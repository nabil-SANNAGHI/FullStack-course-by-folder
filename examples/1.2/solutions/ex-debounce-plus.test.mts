// file: examples/1.2/solutions/ex-debounce-plus.test.mts
import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { debounce } from "./ex-debounce-plus.mts";

afterEach(() => mock.timers.reset()); // real timers back after every test

test("call still debounces", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const seen: string[] = [];
  const search = debounce((query) => seen.push(query), 300);
  search.call("m");
  mock.timers.tick(100);
  search.call("mug");
  mock.timers.tick(300);
  assert.deepEqual(seen, ["mug"]);
});

test("cancel drops the pending call", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const seen: string[] = [];
  const search = debounce((query) => seen.push(query), 300);
  search.call("mug");
  search.cancel(); // the panel closes
  mock.timers.tick(300);
  assert.deepEqual(seen, []);
});

test("flush runs the pending call at once, and only once", () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const seen: string[] = [];
  const search = debounce((query) => seen.push(query), 300);
  search.call("mug");
  search.flush(); // Enter is pressed
  assert.deepEqual(seen, ["mug"]);
  mock.timers.tick(300); // the timer was cleared: no second run
  search.flush(); // nothing pending
  assert.deepEqual(seen, ["mug"]);
});
