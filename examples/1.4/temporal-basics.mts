// file: examples/1.4/temporal-basics.mts
// Temporal is a global namespace, like Math or Intl; no import is needed.
// from parses ISO 8601 text; the Z means the time is UTC
const placed = Temporal.Instant.from("2026-03-08T06:30:00Z");
console.log(placed); // console.log shows no fields: print toString() instead
console.log(placed.toString(), placed.epochMilliseconds);

const zones = ["America/New_York", "Asia/Tokyo", "Pacific/Auckland", "Pacific/Pago_Pago"];
for (const zone of zones) {
  const local = placed.toZonedDateTimeISO(zone); // the same instant on that zone's clocks
  console.log(local.toString().padEnd(48), local.toPlainDate().toString());
}
try {
  placed.toZonedDateTimeISO("Mars/Olympus"); // not an IANA time zone id
} catch (error) {
  console.log(String(error));
}

// A calendar date: no time, no zone. add returns a new value (values are immutable)
const start = Temporal.PlainDate.from("2026-01-31");
console.log(start.add({ months: 1 }).toString()); // no February 31: the month's last day
const end = Temporal.PlainDate.from("2026-03-15");
// until: the Duration from start to end; largestUnit picks the biggest unit used
const byMonths = start.until(end, { largestUnit: "months" });
console.log(start.until(end).toString(), byMonths.toString());
// === compares object identity; equals and compare (-1, 0, 1) compare the dates
const again = Temporal.PlainDate.from("2026-01-31");
console.log(start === again, start.equals(again), Temporal.PlainDate.compare(start, end));

// The bridge to Date: both sides hold milliseconds since the epoch
const legacy = new Date(placed.epochMilliseconds);
const back = Temporal.Instant.fromEpochMilliseconds(legacy.getTime());
console.log(legacy.toISOString(), back.equals(placed));

// Intl.DateTimeFormat: a reusable formatter for one locale, style and time zone
const tokyo = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "full",
  timeStyle: "short",
  timeZone: "Asia/Tokyo",
});
console.log(tokyo.format(legacy)); // TypeScript 6.0.3 types format for Date or number
