// file: examples/1.4/solutions/ex-delivery-window.mts
// Solution to "Challenge: delivery window" (Section 1.4.10), from the starter
// examples/1.4/exercises/ex-delivery-window.mts. Exports only; the demo is in
// ex-delivery-window-demo.mts.
const BUSINESS_DAYS = 3;
const DEADLINE = Temporal.PlainTime.from("17:00"); // local wall-clock time

// Calendar arithmetic on a plain date: no zone, no DST, no hours
function addBusinessDays(date: Temporal.PlainDate, days: number): Temporal.PlainDate {
  let next = date;
  let added = 0;
  while (added < days) {
    next = next.add({ days: 1 });
    if (next.dayOfWeek <= 5) added += 1; // 1 = Monday ... 7 = Sunday
  }
  return next;
}

// The zone id, not an offset, decides each date's offset (Section 1.4.7)
export function deliveryDeadline(placedAt: Temporal.Instant, timeZone: string): string {
  const placedDay = placedAt.toZonedDateTimeISO(timeZone).toPlainDate(); // local day
  const day = addBusinessDays(placedDay, BUSINESS_DAYS);
  return day.toZonedDateTime({ timeZone, plainTime: DEADLINE }).toString();
}
