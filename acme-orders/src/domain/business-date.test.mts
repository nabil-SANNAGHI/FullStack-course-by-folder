// file: acme-orders/src/domain/business-date.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { shipDate } from "./business-date.mts";
import type { BusinessCalendar } from "./business-date.mts";

const newYork: BusinessCalendar = {
  timeZone: "America/New_York",
  cutoff: "14:00",
  holidays: ["2026-12-25"],
};
const tokyo: BusinessCalendar = { ...newYork, timeZone: "Asia/Tokyo" };

// The ship date for an instant written in UTC, as ISO text such as "2026-12-01"
function ships(utc: string, calendar: BusinessCalendar): string {
  return shipDate(Temporal.Instant.from(utc), calendar).toString();
}

test("the cut-off is judged on the warehouse's clock", () => {
  assert.equal(ships("2026-12-01T18:59:00Z", newYork), "2026-12-01"); // 13:59 EST
  assert.equal(ships("2026-12-01T19:00:00Z", newYork), "2026-12-02"); // 14:00 EST
  // one instant, two warehouses: 01:00 in New York, 15:00 in Tokyo
  assert.equal(ships("2026-12-01T06:00:00Z", newYork), "2026-12-01");
  assert.equal(ships("2026-12-01T06:00:00Z", tokyo), "2026-12-02");
});

test("weekends and holidays are skipped", () => {
  // Thursday 15:00 after the cut-off; Friday is the 25th, a holiday; then a weekend
  assert.equal(ships("2026-12-24T20:00:00Z", newYork), "2026-12-28");
  assert.equal(ships("2026-03-06T19:30:00Z", newYork), "2026-03-09"); // Friday 14:30
});

test("after DST starts, 14:00 is 18:00 UTC, not 19:00", () => {
  assert.equal(ships("2026-03-09T17:59:00Z", newYork), "2026-03-09"); // 13:59 EDT
  // a fixed -05:00 offset would read 13:30 and ship the same day
  assert.equal(ships("2026-03-09T18:30:00Z", newYork), "2026-03-10"); // 14:30 EDT
});
