// file: examples/1.4/solutions/ex-delivery-window.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { deliveryDeadline } from "./ex-delivery-window.mts";

const NY = "America/New_York";
const deadline = (instant: string): string =>
  deliveryDeadline(Temporal.Instant.from(instant), NY);

test("17:00 local on both sides of the 2026 DST changes", () => {
  assert.equal(
    deadline("2026-03-05T15:00:00Z"),
    "2026-03-10T17:00:00-04:00[America/New_York]",
  );
  assert.equal(
    deadline("2026-10-29T15:00:00Z"),
    "2026-11-03T17:00:00-05:00[America/New_York]",
  );
});

test("the local date counts, not the UTC date", () => {
  // Saturday 02:00 UTC is still Friday 21:00 in New York
  assert.equal(
    deadline("2026-03-07T02:00:00Z"),
    "2026-03-11T17:00:00-04:00[America/New_York]",
  );
});

test("an unknown zone id throws", () => {
  const placed = Temporal.Instant.from("2026-03-05T15:00:00Z");
  assert.throws(() => deliveryDeadline(placed, "Mars/Base"), RangeError);
});
