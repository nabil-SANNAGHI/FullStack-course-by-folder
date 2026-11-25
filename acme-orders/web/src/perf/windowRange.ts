// file: acme-orders/web/src/perf/windowRange.ts
// Section 2.10.7's windowing arithmetic, plus one clamp: a scroll position past the end
// of a list that just got shorter (a new search) shows its last rows, not none.
export type WindowInput = {
  scrollTop: number; // pixels scrolled from the top of the list
  rowHeight: number; // every row's height in pixels; the rows use the same number
  viewportHeight: number; // the scroll container's maximum height in pixels
  count: number; // how many rows the whole list has
  overscan: number; // extra rows rendered above and below the visible ones
};

// Indexes [first, last) to render: `last` is excluded, as in Array.prototype.slice.
export function windowRange(input: WindowInput): { first: number; last: number } {
  const { scrollTop, rowHeight, viewportHeight, count, overscan } = input;
  const maxTop = Math.max(0, count * rowHeight - viewportHeight);
  const top = Math.min(Math.max(0, scrollTop), maxTop); // Safari can report < 0
  const first = Math.max(0, Math.floor(top / rowHeight) - overscan);
  const last = Math.min(count, Math.ceil((top + viewportHeight) / rowHeight) + overscan);
  return { first, last };
}
