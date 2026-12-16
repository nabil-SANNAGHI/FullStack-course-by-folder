import assert from "node:assert/strict";
import { test } from "node:test";
import { formatMetric, rateMetric } from "../src/perf/formatMetric";
import { singleFlight } from "../src/perf/singleFlight";

test("perf: a value on a bound gets the better rating", () => {
  assert.equal(rateMetric("LCP", 2500), "good");
  assert.equal(rateMetric("LCP", 2501), "needs-improvement");
  assert.equal(rateMetric("LCP", 4000), "needs-improvement");
  assert.equal(rateMetric("LCP", 4001), "poor");
});

test("perf: CLS and INP use their own bounds", () => {
  assert.equal(rateMetric("CLS", 0.1), "good");
  assert.equal(rateMetric("CLS", 0.25), "needs-improvement");
  assert.equal(rateMetric("CLS", 0.2501), "poor");
  assert.equal(rateMetric("INP", 200), "good");
  assert.equal(rateMetric("INP", 312), "needs-improvement");
});

test("perf: a metric is one line of JSON with a rounded value", () => {
  const value = 0.00210000001;
  const metric = { name: "CLS", value, navigationType: "navigate" } as const;
  const line = formatMetric(metric);
  assert.equal(line.includes("\n"), false);
  assert.deepEqual(JSON.parse(line), {
    name: "CLS",
    value: 0.0021,
    rating: "good",
    navigationType: "navigate",
  });
});

test("perf: concurrent callers share one promise", async () => {
  let calls = 0;
  const load = singleFlight(async () => {
    calls += 1;
    return calls;
  });
  const [first, second] = [load(), load()];
  assert.equal(first, second);
  assert.deepEqual(await Promise.all([first, second]), [1, 1]);
  assert.equal(calls, 1);
});

test("perf: a call after the promise settles runs again", async () => {
  let calls = 0;
  const load = singleFlight(async () => (calls += 1));
  assert.equal(await load(), 1);
  assert.equal(await load(), 2);
});

test("perf: a rejection is shared, then the next call runs again", async () => {
  let calls = 0;
  const load = singleFlight(async () => {
    calls += 1;
    if (calls === 1) throw new Error("down");
    return calls;
  });
  const results = await Promise.allSettled([load(), load()]);
  assert.deepEqual(results.map((r) => r.status), ["rejected", "rejected"]);
  assert.equal(calls, 1);
  assert.equal(await load(), 2);
});
