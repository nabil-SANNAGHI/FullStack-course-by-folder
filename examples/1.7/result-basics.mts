// file: examples/1.7/result-basics.mts
import { ValidationError } from "./app-error.mts";

// A Result type: the | reads "either this shape or that one" (Chapter 1.10).
// ok: true means ok holds exactly the value true; ok: false, exactly false.
type QuantityResult =
  | { readonly ok: true; readonly quantity: number }
  | { readonly ok: false; readonly error: ValidationError };

function parseQuantity(text: string): QuantityResult {
  const quantity = Number(text);
  if (!Number.isInteger(quantity) || quantity <= 0) {
    const message = `quantity must be a positive integer, got "${text}"`;
    return { ok: false, error: new ValidationError(message) }; // returned, not thrown
  }
  return { ok: true, quantity };
}

for (const text of ["3", "-1"]) {
  const result = parseQuantity(text);
  if (result.ok) {
    // here TypeScript knows result is the ok: true shape, so .quantity exists
    console.log(`ok ${result.quantity}`);
  } else {
    console.log(`error ${String(result.error)}`);
  }
}
