// file: examples/1.5/solutions/ex-date-range.mts
// Solution to "Independent: date range" (Section 1.5.9). No starter; this module only
// exports, and ex-date-range.test.mts tests it.
export class DateRange {
  readonly #start: Temporal.PlainDate;
  readonly #end: Temporal.PlainDate;

  constructor(start: Temporal.PlainDate, end: Temporal.PlainDate) {
    this.#start = start;
    this.#end = end;
  }

  // A generator method: every loop or spread gets a fresh iterator (Section 1.5.5)
  *[Symbol.iterator](): Generator<Temporal.PlainDate, void, undefined> {
    let day = this.#start;
    while (Temporal.PlainDate.compare(day, this.#end) <= 0) {
      yield day;
      day = day.add({ days: 1 }); // PlainDate is immutable: add returns a new date
    }
  }
}
