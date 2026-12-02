// Starter for the exercise "Challenge: delivery window" (Section 1.4.10). Copy this
// file to examples/1.4/solutions/ex-delivery-window.mts and rewrite it there.
const DAY_MS = 24 * 60 * 60 * 1000;
const NEW_YORK_OFFSET = "-05:00"; // Bug: New York is -05:00 only outside DST

// Promise: delivered within 3 business days (weekdays), by 17:00 New York time
function deliveryDeadline(placedAt: Date): Date {
  let day = placedAt;
  let added = 0;
  while (added < 3) {
    day = new Date(day.getTime() + DAY_MS);
    const weekday = day.getUTCDay(); // 0 = Sunday, 6 = Saturday
    if (weekday !== 0 && weekday !== 6) added += 1;
  }
  const date = day.toISOString().slice(0, 10); // "2026-03-10"
  return new Date(`${date}T17:00:00${NEW_YORK_OFFSET}`);
}

const newYork = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  dateStyle: "medium",
  timeStyle: "short",
});
// Thursday orders: one before DST starts (2026-03-08), one before it ends (2026-11-01)
for (const placed of ["2026-03-05T15:00:00Z", "2026-10-29T15:00:00Z"]) {
  const deadline = deliveryDeadline(new Date(placed));
  console.log(placed, "->", newYork.format(deadline));
}
