// file: examples/1.4/date-only.mts
// A due date a customer picked: a calendar date with no time and no zone
const due = new Date("2026-03-08"); // bug: a date-only string means UTC midnight
console.log(String(due), due.getDate()); // getDate: the day of the month, local zone
console.log(due.toISOString()); // diagnosis: the stored instant is midnight in UTC

const fixed = Temporal.PlainDate.from("2026-03-08"); // fix: a date, nothing more
console.log(fixed.toString(), fixed.day);
