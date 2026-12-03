// file: examples/1.7/solutions/ex-report-sources.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { openReportSources } from "./ex-report-sources.mts";
import type { Open } from "./ex-report-sources.mts";

// A fake open that logs each open and close, and fails for the name "bad".
function recorder(log: string[]): Open {
  return (name) => {
    if (name === "bad") throw new Error(`cannot open ${name}`);
    log.push(`open ${name}`);
    return { name, [Symbol.dispose]: () => log.push(`close ${name}`) };
  };
}

test("success: all open until the caller disposes, then closed in reverse", () => {
  const log: string[] = [];
  {
    using _sources = openReportSources(["orders", "stock", "prices"], recorder(log));
    assert.deepEqual(log, ["open orders", "open stock", "open prices"]);
  }
  assert.deepEqual(log.slice(3), ["close prices", "close stock", "close orders"]);
});

test("the third open fails: the first two are closed at once", () => {
  const log: string[] = [];
  assert.throws(() => openReportSources(["orders", "stock", "bad"], recorder(log)), {
    message: "cannot open bad",
  });
  assert.deepEqual(log, ["open orders", "open stock", "close stock", "close orders"]);
});
