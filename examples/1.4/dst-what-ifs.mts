// file: examples/1.4/dst-what-ifs.mts
// New York's clocks jump from 02:00 to 03:00 on 2026-03-08 (daylight saving time starts)
// and fall back from 02:00 to 01:00 on 2026-11-01.
const zone = "America/New_York";
// The [America/New_York] suffix names the zone; the offset is worked out from it
const noon = Temporal.ZonedDateTime.from("2026-03-07T12:00[America/New_York]");
const nextDay = noon.add({ days: 1 }); // a calendar day: same wall-clock time
console.log(nextDay.toString(), nextDay.hoursInDay); // hoursInDay: that date's length
console.log(noon.add({ hours: 24 }).toString()); // 24 exact hours

// PlainDateTime: a date and a time of day with no zone, so it can name a time that
// did not happen (02:30 was skipped) or happened twice (01:30 in November)
// disambiguation: "compatible" (the default) moves a skipped time forward by the gap
// and takes the first of a repeated one; "earlier" and "later" pick; "reject" throws
const modes = ["compatible", "earlier", "later", "reject"] as const;
for (const text of ["2026-03-08T02:30", "2026-11-01T01:30"]) {
  const wallClock = Temporal.PlainDateTime.from(text);
  for (const disambiguation of modes) {
    try {
      const zoned = wallClock.toZonedDateTime(zone, { disambiguation });
      console.log(text, disambiguation.padEnd(10), zoned.toString());
    } catch (error) {
      console.log(text, disambiguation.padEnd(10), String(error));
    }
  }
}

// overflow: "constrain" (the default) clamps to the month's last day; "reject" throws
try {
  Temporal.PlainDate.from("2026-01-31").add({ months: 1 }, { overflow: "reject" });
} catch (error) {
  console.log(String(error));
}

// One instant, three locales; an Instant has no zone, so the timeZone option gives one
const placed = Temporal.Instant.from("2026-03-08T06:30:00Z");
// as const keeps "short" as the literal the option type expects
const style = "short";
const options = { dateStyle: style, timeStyle: style, timeZone: "Asia/Tokyo" } as const;
for (const locale of ["en-GB", "de-DE", "ja-JP"]) {
  console.log(locale, placed.toLocaleString(locale, options));
}
