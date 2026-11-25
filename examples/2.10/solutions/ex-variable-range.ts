// file: examples/2.10/solutions/ex-variable-range.ts
// Windowing for rows of known, different heights: pure, no React, no DOM.

// Running totals: offs[i] is where row i starts; the last entry is the full height.
export function offsets(heights: number[]): number[] {
  const offs = [0];
  for (const h of heights) offs.push(offs[offs.length - 1]! + h);
  return offs;
}

// How many leading rows have a start that passes `test`. The starts only grow, so the
// rows that pass come first: halve the search range instead of walking every row.
function countLeading(offs: number[], test: (start: number) => boolean): number {
  let low = 0; // rows [0, low) are known to pass
  let high = offs.length - 1; // the row count; rows [high, count) are known to fail
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (test(offs[mid]!)) low = mid + 1;
    else high = mid;
  }
  return low;
}

export type VariableInput = {
  offs: number[]; // from offsets()
  scrollTop: number;
  viewportHeight: number;
  overscan: number;
};

// Indexes [first, last) to render, as windowRange returns them.
export function variableRange(input: VariableInput): { first: number; last: number } {
  const { offs, scrollTop, viewportHeight, overscan } = input;
  const count = offs.length - 1;
  if (count === 0) return { first: 0, last: 0 };
  const top = Math.max(0, scrollTop); // negative scrollTop counts as the top
  // The first visible row is the last one starting at or above the top edge.
  const firstVisible = countLeading(offs, (start) => start <= top) - 1;
  // Every row starting above the bottom edge is at least partly visible.
  const end = countLeading(offs, (start) => start < top + viewportHeight);
  return {
    first: Math.max(0, firstVisible - overscan),
    last: Math.min(count, end + overscan),
  };
}
