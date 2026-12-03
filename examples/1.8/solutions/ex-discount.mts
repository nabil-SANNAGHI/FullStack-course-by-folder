// file: examples/1.8/solutions/ex-discount.mts
// Solution to "Independent: a CommonJS caller" (Section 1.8.10).
export function discountCents(cents: number, percent: number): number {
  return Math.round((cents * percent) / 100);
}

export function applyDiscount(cents: number, percent: number): number {
  return cents - discountCents(cents, percent);
}

// A function is an object: the helper rides along as a property.
applyDiscount.discountCents = discountCents;

// The string export name "module.exports" chooses what require() returns.
export { applyDiscount as "module.exports" };
