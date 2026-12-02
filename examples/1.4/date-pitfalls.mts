// file: examples/1.4/date-pitfalls.mts
// Run with TZ=America/New_York in front of the command: TZ sets the process's local
// time zone for that one run. A Date is one number, the milliseconds since the epoch
// (1970-01-01T00:00:00Z), plus methods that read it in the machine's local zone.
const jan31 = new Date(2026, 0, 31); // local midnight; months count from 0 (0 = January)
console.log(jan31.getMonth(), jan31.getTime()); // getTime: the stored millisecond count

// A date-only string is read as UTC midnight; a date-time without Z as local time
console.log(String(new Date("2026-03-08")));
// toISOString writes the instant as ISO 8601 text in UTC (the trailing Z)
console.log(new Date("2026-03-08T00:00").toISOString());

const rolled = new Date(Date.UTC(2026, 0, 31)); // Date.UTC: the count for a UTC date
rolled.setUTCMonth(1); // mutates the Date: February 31 rolls over into March
console.log(rolled.toISOString());

// Invalid dates are not errors: an impossible day rolls over, garbage becomes NaN
console.log(new Date("2026-02-30").toISOString(), new Date("nope").getTime());
