// file: examples/1.6/solutions/ex-promisify.test.mts
import assert from "node:assert/strict";
import { mock, test } from "node:test";
import { loadRateAsync } from "./ex-promisify.mts";

test("fulfills with the rate", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const rate = loadRateAsync("EUR");
  mock.timers.tick(10); // the legacy API's 10 ms, without waiting for them
  assert.equal(await rate, 0.92);
  mock.timers.reset();
});

test("rejects with the callback's error", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const rate = loadRateAsync("JPY");
  mock.timers.tick(10);
  await assert.rejects(rate, { message: "no rate for JPY" });
  mock.timers.reset();
});
