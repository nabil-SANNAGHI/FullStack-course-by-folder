// file: examples/1.8/snapshot-counter.mts
// This module prints nothing.
let count = 0;

export function increment(): void {
  count += 1;
}

export default count; // an expression: exports the value count has now (0)
