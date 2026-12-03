// file: examples/1.7/supplier-line.mts
// Parses one line of a supplier's file. This module prints nothing.
import { ValidationError } from "./app-error.mts";

export interface SupplierLine {
  readonly sku: string;
  readonly quantity: number;
  readonly unitPrice: number; // integer minor units (Section 1.4.5)
}

// Like Section 1.4.8's parseMoney: "4.50" gives 450, anything else a RangeError.
export function parseUnitPrice(text: string): number {
  const match = /^(\d+)\.(\d{2})$/.exec(text); // digits, a point, two digits
  if (match === null) throw new RangeError(`not a decimal amount: "${text}"`);
  const [, whole = "", cents = ""] = match;
  return Number(whole + cents);
}

// "SKU;quantity;unit price", line lineNo of the file from supplier
export function parseSupplierLine(
  text: string,
  lineNo: number,
  supplier: string,
): SupplierLine {
  const [sku = "", quantity = "", price = ""] = text.split(";");
  try {
    return { sku, quantity: Number(quantity), unitPrice: parseUnitPrice(price) };
  } catch (error: unknown) {
    // wrap: a new error that says where, with the original kept as its cause
    const message = `line ${lineNo} of ${supplier} is invalid`;
    throw new ValidationError(message, { cause: error });
  }
}
