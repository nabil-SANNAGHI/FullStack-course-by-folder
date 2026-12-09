// file: examples/1.11/exercises/ex-pluck/pluck.mts
// Starter for Guided 1 (Section 1.11.11). pluck takes one property out of every row,
// but its types only say "unknown", so the compiler cannot tell a typo from a key.
export function pluck(
  rows: readonly Record<string, unknown>[],
  key: string,
): unknown[] {
  return rows.map((row) => row[key]);
}
