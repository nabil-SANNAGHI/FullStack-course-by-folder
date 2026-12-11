// file: examples/3.7/exercises/ex-stream.test.mts
// T=examples/3.7/exercises
// Your file:  node --import tsx --test $T/ex-stream.test.mts
// Solution:   SOLUTION=1 node --import tsx --test $T/ex-stream.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";

const target = process.env["SOLUTION"] === "1" ? "../solutions" : ".";
const { tickStream } = (await import(
  `${target}/ex-stream.mts`
)) as typeof import("./ex-stream.mts");

// A fake clock: nothing runs until the test calls fire(), and active counts the
// timers that were started and not yet cleared.
function fakeTimers() {
  const live = new Map<number, () => void>();
  let next = 1;
  return {
    setInterval(run: () => void): number {
      live.set(next, run);
      return next++;
    },
    clearInterval(id: unknown): void {
      live.delete(id as number);
    },
    fire(): void {
      for (const run of [...live.values()]) run();
    },
    get active(): number {
      return live.size;
    },
  };
}

test("each tick is one NDJSON line", async () => {
  const timers = fakeTimers();
  const reader = tickStream(timers).getReader();
  timers.fire();
  timers.fire();
  const text = new TextDecoder();
  assert.equal(text.decode((await reader.read()).value), '{"tick":1}\n');
  assert.equal(text.decode((await reader.read()).value), '{"tick":2}\n');
  await reader.cancel();
});

test("cancelling the reader clears the timer", async () => {
  const timers = fakeTimers();
  const reader = tickStream(timers).getReader();
  assert.equal(timers.active, 1);
  timers.fire();
  await reader.read();
  await reader.cancel();
  assert.equal(timers.active, 0);
});

test("a tick after the client left does not throw", async () => {
  const timers = fakeTimers();
  const reader = tickStream(timers).getReader();
  await reader.cancel();
  assert.doesNotThrow(() => timers.fire());
  assert.equal(timers.active, 0);
});

test("cancelling before the first tick also clears the timer", async () => {
  const timers = fakeTimers();
  await tickStream(timers).cancel();
  assert.equal(timers.active, 0);
});
