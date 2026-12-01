// file: examples/1.2/timing.test.mts
import { mock, test } from "node:test";
import assert from "node:assert/strict";
import { debounce } from "./debounce.mts";
import { throttle } from "./throttle.mts";

test("debounce calls once, with the last value, after the quiet period", () => {
  mock.timers.enable({ apis: ["setTimeout"] }); // fake setTimeout/clearTimeout
  const seen: string[] = [];
  const search = debounce((query) => seen.push(query), 300);

  search("m");
  mock.timers.tick(100); // advance the fake clock by 100 ms, instantly
  search("mu");
  mock.timers.tick(100);
  search("mug");
  assert.deepEqual(seen, []); // nothing yet: each call restarted the wait
  mock.timers.tick(300);
  assert.deepEqual(seen, ["mug"]);
  mock.timers.reset(); // give the real timers back
});

test("throttle runs the first call, then at most one per interval", () => {
  mock.timers.enable({ apis: ["Date"], now: 0 }); // Date.now() starts at 0
  const seen: number[] = [];
  const onScroll = throttle((index) => seen.push(index), 100);

  for (let index = 0; index < 5; index += 1) {
    onScroll(index); // calls at 0, 30, 60, 90, 120 ms
    mock.timers.tick(30);
  }
  assert.deepEqual(seen, [0, 4]); // 30-90 dropped; 120 is at least 100 ms after 0
  mock.timers.reset();
});
