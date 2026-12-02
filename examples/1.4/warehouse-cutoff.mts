// file: examples/1.4/warehouse-cutoff.mts
// An order ships today if it arrives before the warehouse's 14:00 cut-off, otherwise
// tomorrow (weekends and holidays come in the lab, Section 1.4.8).

// Buggy: the cut-off kept as an hour of the UTC clock, "today" taken in UTC
function shipDateUtc(placed: Temporal.Instant, utcHour: number): Temporal.PlainDate {
  const utc = placed.toZonedDateTimeISO("UTC");
  const today = utc.toPlainDate(); // the date part: no time, no zone
  return utc.hour < utcHour ? today : today.add({ days: 1 });
}

// Fixed: date and time on the warehouse's own clocks, the cut-off as a wall-clock time
const CUTOFF = Temporal.PlainTime.from("14:00"); // a time of day with no date or zone
function shipDate(placed: Temporal.Instant, timeZone: string): Temporal.PlainDate {
  const local = placed.toZonedDateTimeISO(timeZone);
  const today = local.toPlainDate();
  const beforeCutoff = Temporal.PlainTime.compare(local.toPlainTime(), CUTOFF) < 0;
  return beforeCutoff ? today : today.add({ days: 1 });
}

// [zone, instant the order arrived, the UTC hour the old code stored as the cut-off]
const orders = [
  ["Asia/Tokyo", "2026-12-02T06:00:00Z", 14], // "14:00" read on the server's UTC clock
  ["America/New_York", "2026-03-05T19:30:00Z", 19], // 14:00 EST was 19:00 UTC
  ["America/New_York", "2026-03-09T18:30:00Z", 19], // ... but 14:00 EDT is 18:00 UTC
] as const;

for (const [zone, text, utcHour] of orders) {
  const placed = Temporal.Instant.from(text);
  // toLocaleString formats with Intl.DateTimeFormat for a locale and options
  const local = placed
    .toZonedDateTimeISO(zone)
    .toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" });
  const old = shipDateUtc(placed, utcHour).toString();
  const fixed = shipDate(placed, zone).toString();
  console.log(zone.padEnd(17), local.padEnd(19), "old", old, "new", fixed);
}
