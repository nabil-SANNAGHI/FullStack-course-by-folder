// file: examples/1.7/solutions/ex-order-lines.mts
// Solution to "Independent: order lines" (Section 1.7.10). This module prints nothing.

export class ValidationError extends Error {
  name = "ValidationError";
}

export interface OrderLine {
  readonly sku: string;
  readonly quantity: number;
}

// One line's outcome: concrete here, until Section 1.11.3 makes Result generic.
export type LineResult =
  | { readonly ok: true; readonly line: OrderLine }
  | { readonly ok: false; readonly error: ValidationError };

// One Result per non-blank "sku,quantity" line; line numbers count from 1.
export function parseOrderLines(csv: string): LineResult[] {
  const results: LineResult[] = [];
  for (const [index, text] of csv.split("\n").entries()) {
    if (text.trim() === "") continue; // blank lines (and a final newline) are skipped
    const lineNo = index + 1;
    const [sku = "", quantityText = ""] = text.split(",");
    const quantity = Number(quantityText);
    if (sku === "") {
      results.push({ ok: false, error: new ValidationError(`line ${lineNo}: no SKU`) });
    } else if (!Number.isInteger(quantity) || quantity <= 0) {
      const message = `line ${lineNo}: bad quantity "${quantityText}"`;
      results.push({ ok: false, error: new ValidationError(message) });
    } else {
      results.push({ ok: true, line: { sku, quantity } });
    }
  }
  return results;
}

// All-or-nothing: every line, or one AggregateError naming every bad line.
export function requireAll(results: readonly LineResult[]): OrderLine[] {
  const lines: OrderLine[] = [];
  const errors: ValidationError[] = [];
  for (const result of results) {
    if (result.ok) lines.push(result.line); // TypeScript knows the member (1.10)
    else errors.push(result.error);
  }
  if (errors.length > 0) {
    const message = `${errors.length} of ${results.length} lines invalid`;
    throw new AggregateError(errors, message);
  }
  return lines;
}
