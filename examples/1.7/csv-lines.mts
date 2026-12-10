// file: examples/1.7/csv-lines.mts
import { ValidationError } from "./app-error.mts";
import { parseUnitPrice } from "./supplier-line.mts"; // throws RangeError (1.7.2)

interface OrderLine {
  readonly sku: string;
  readonly quantity: number;
  readonly unitPrice: number; // integer minor units
}

// Concrete for now; Section 1.11.3 writes one generic Result for every success type.
type LineResult =
  | { readonly ok: true; readonly line: OrderLine }
  | { readonly ok: false; readonly error: ValidationError };

function parseLine(text: string, lineNo: number): LineResult {
  const [sku = "", quantityText = "", priceText = ""] = text.split(",");
  const quantity = Number(quantityText);
  if (!Number.isInteger(quantity) || quantity <= 0) {
    const message = `line ${lineNo}: bad quantity "${quantityText}"`;
    return { ok: false, error: new ValidationError(message) };
  }
  try {
    return { ok: true, line: { sku, quantity, unitPrice: parseUnitPrice(priceText) } };
  } catch (error: unknown) {
    // translate the lower layer's throw into this layer's error, keeping the cause
    const message = `line ${lineNo}: bad price`;
    return { ok: false, error: new ValidationError(message, { cause: error }) };
  }
}

// For callers that want all lines or nothing: one exception holding every failure.
function requireAll(results: readonly LineResult[]): OrderLine[] {
  const lines: OrderLine[] = [];
  const errors: ValidationError[] = [];
  for (const result of results) {
    if (result.ok) lines.push(result.line);
    else errors.push(result.error);
  }
  if (errors.length > 0) {
    const message = `${errors.length} of ${results.length} lines invalid`;
    throw new AggregateError(errors, message);
  }
  return lines;
}

// sku,quantity,price: line 2 has a negative quantity, line 5 a price without cents
const csv = [
  "MUG-1,3,4.50",
  "TEE-2,-1,12.00",
  "CAP-3,1,9.99",
  "PEN-4,10,0.80",
  "BAG-5,2,12",
];
const results = csv.map((text, index) => parseLine(text, index + 1));

const failures: ValidationError[] = [];
for (const result of results) {
  if (!result.ok) failures.push(result.error);
}
console.log(`${results.length - failures.length} ok, ${failures.length} failed:`);
for (const error of failures) {
  const cause = error.cause === undefined ? "" : ` <- ${String(error.cause)}`;
  console.log(`  ${error.message}${cause}`);
}

try {
  requireAll(results);
} catch (error: unknown) {
  if (!(error instanceof AggregateError)) throw error;
  console.log(`${String(error)} (errors.length: ${error.errors.length})`);
}
