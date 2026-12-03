// file: examples/1.7/broken/result-unchecked.mts
import { ValidationError } from "../app-error.mts";

type QuantityResult =
  | { readonly ok: true; readonly quantity: number }
  | { readonly ok: false; readonly error: ValidationError };

function parseQuantity(text: string): QuantityResult {
  const quantity = Number(text);
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return { ok: false, error: new ValidationError(`bad quantity "${text}"`) };
  }
  return { ok: true, quantity };
}

const result = parseQuantity("-1");
console.log(result.quantity * 2); // ok was never checked
