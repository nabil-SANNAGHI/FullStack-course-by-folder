// file: acme-orders/src/domain/business-date.mts
// Business days and ship dates in a warehouse's own time zone (Section 1.4.7). Pure:
// the instant arrives as an argument (Section 1.2.5); nothing reads Temporal.Now.

export interface BusinessCalendar {
  readonly timeZone: string; // IANA id, for example "America/New_York"
  readonly cutoff: string; // local wall-clock time, "14:00"; later orders wait a day
  readonly holidays: readonly string[]; // ISO dates, "2026-12-25"
}

// A business day is a weekday that is not a holiday. dayOfWeek: 1 = Monday, 7 = Sunday.
// includes compares with SameValueZero (Section 1.4.3); toString gives "2026-12-25".
export function isBusinessDay(
  date: Temporal.PlainDate,
  calendar: BusinessCalendar,
): boolean {
  return date.dayOfWeek <= 5 && !calendar.holidays.includes(date.toString());
}

export function nextBusinessDay(
  date: Temporal.PlainDate,
  calendar: BusinessCalendar,
): Temporal.PlainDate {
  let next = date.add({ days: 1 });
  while (!isBusinessDay(next, calendar)) next = next.add({ days: 1 });
  return next;
}

// Same day if that local date is a business day and the local time is before the
// cut-off; otherwise the next business day. Bad zones or times throw RangeError.
export function shipDate(
  placedAt: Temporal.Instant,
  calendar: BusinessCalendar,
): Temporal.PlainDate {
  const local = placedAt.toZonedDateTimeISO(calendar.timeZone); // DST rules included
  const today = local.toPlainDate();
  const cutoff = Temporal.PlainTime.from(calendar.cutoff);
  const beforeCutoff = Temporal.PlainTime.compare(local.toPlainTime(), cutoff) < 0;
  return isBusinessDay(today, calendar) && beforeCutoff
    ? today
    : nextBusinessDay(today, calendar);
}
