// file: examples/1.5/solutions/ex-date-range.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { DateRange } from "./ex-date-range.mts";

const date = (text: string): Temporal.PlainDate => Temporal.PlainDate.from(text);
const texts = (dates: Iterable<Temporal.PlainDate>): string[] =>
  Array.from(dates, (day) => day.toString());

test("yields every date from start to end, across a month end", () => {
  const range = new DateRange(date("2026-11-29"), date("2026-12-02"));
  const expected = ["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"];
  assert.deepEqual(texts(range), expected);
});

test("two loops over one range see the same dates", () => {
  const range = new DateRange(date("2026-12-01"), date("2026-12-03"));
  assert.deepEqual(texts(range), texts(range));
  assert.equal([...range].length, 3);
});

test("an end before the start gives no dates", () => {
  assert.deepEqual(texts(new DateRange(date("2026-12-02"), date("2026-12-01"))), []);
});

test("iterator helpers pick the first three weekdays", () => {
  const december = new DateRange(date("2026-12-04"), date("2026-12-31")); // a Friday
  const weekdays = Iterator.from(december).filter((day) => day.dayOfWeek <= 5).take(3);
  assert.deepEqual(texts(weekdays), ["2026-12-04", "2026-12-07", "2026-12-08"]);
});
