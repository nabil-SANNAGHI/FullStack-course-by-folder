// file: examples/1.4/clinic-day-millis.mts
const DAY_MS = 24 * 60 * 60 * 1000; // assumes every day has 24 hours

// broken: an invoice dated 30 October 2026 (local midnight) is due 3 days later
const issued = new Date(2026, 9, 30); // month index from 0: 9 is October
const due = new Date(issued.getTime() + 3 * DAY_MS);
console.log(due.toString()); // local time in the TZ zone
console.log(due.toDateString()); // only the local date: what the invoice shows

// fix: add calendar days, not milliseconds
const issuedOn = Temporal.PlainDate.from("2026-10-30");
console.log(issuedOn.add({ days: 3 }).toString());
const issuedAt = Temporal.ZonedDateTime.from("2026-10-30T00:00[America/New_York]");
console.log(issuedAt.add({ days: 3 }).toString());
console.log(issuedAt.add({ hours: 72 }).toString()); // exact hours: same bug as Date
