// file: examples/2.10/window-range.ts
// The windowing arithmetic for fixed-height rows: pure, no React, no DOM.
export type WindowInput = {
  scrollTop: number; // pixels scrolled from the top of the list
  rowHeight: number; // every row's height in pixels; must match the CSS
  viewportHeight: number; // the scroll container's fixed height in pixels
  count: number; // how many items the whole list has
  overscan: number; // extra rows rendered above and below the visible ones
};

// Indexes [first, last) to render: `last` is excluded, as in Array.prototype.slice.
export function windowRange(input: WindowInput): { first: number; last: number } {
  const { scrollTop, rowHeight, viewportHeight, count, overscan } = input;
  const top = Math.max(0, scrollTop); // Safari's bounce can report negative values
  const first = Math.max(0, Math.floor(top / rowHeight) - overscan);
  const last = Math.min(count, Math.ceil((top + viewportHeight) / rowHeight) + overscan);
  return { first: Math.min(first, last), last };
}
