// file: examples/1.4/solutions/ex-quantity.mts
// Solution to "Guided: bulk-order link" (Section 1.4.10), from the starter
// examples/1.4/exercises/ex-quantity.mts. This module only exports; the demo is in
// ex-quantity-demo.mts.

// Converts explicitly (Section 1.4.3) and accepts only whole numbers of at least 1
export function parseQuantity(text: string): number {
  const trimmed = text.trim();
  if (trimmed === "") throw new RangeError("quantity is missing");
  const value = Number(trimmed); // explicit conversion; "2.5" stays 2.5, "x" is NaN
  // isSafeInteger is false for NaN, fractions and Infinity
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`not a positive whole quantity: "${text}"`);
  }
  return value;
}
