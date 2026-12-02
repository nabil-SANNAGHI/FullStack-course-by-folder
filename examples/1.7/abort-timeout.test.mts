// file: examples/1.7/abort-timeout.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { sleep } from "./abortable.mts";

test("mock timers do not advance AbortSignal.timeout", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const signal = AbortSignal.timeout(100);
  t.mock.timers.tick(100);
  assert.equal(signal.aborted, false); // its clock is not the mocked setTimeout
});

test("a timeout built from setTimeout aborts the sleep", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const controller = new AbortController();
  // the same kind of reason AbortSignal.timeout uses: (message, name)
  const reason = new DOMException("took too long", "TimeoutError");
  setTimeout(() => controller.abort(reason), 50);
  const waiting = sleep(1000, controller.signal);
  t.mock.timers.tick(49);
  assert.equal(controller.signal.aborted, false);
  t.mock.timers.tick(1);
  await assert.rejects(waiting, { name: "TimeoutError" });
});
