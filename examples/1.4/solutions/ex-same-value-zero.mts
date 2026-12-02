// file: examples/1.4/solutions/ex-same-value-zero.mts
// Solution to "Independent: SameValueZero" (Section 1.4.10)

// Like ===, except that NaN equals NaN; 0 and -0 stay equal, as with ===
export function sameValueZero(a: unknown, b: unknown): boolean {
  if (typeof a === "number" && typeof b === "number") {
    if (Number.isNaN(a) && Number.isNaN(b)) return true;
  }
  return a === b;
}
