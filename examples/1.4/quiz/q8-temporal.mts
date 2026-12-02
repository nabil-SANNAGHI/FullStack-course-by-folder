// file: examples/1.4/quiz/q8-temporal.mts
const due = Temporal.PlainDate.from("2026-01-31").add({ months: 1 });
console.log(due.toString());

const noon = Temporal.ZonedDateTime.from("2026-03-07T12:00[America/New_York]");
console.log(noon.add({ days: 1 }).toString());
console.log(noon.add({ hours: 24 }).toString());
