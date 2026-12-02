// file: examples/1.7/error-classes.mts
import { AppError, ValidationError } from "./app-error.mts";
import { parseSupplierLine } from "./supplier-line.mts";

// The cause chain: each wrapper's cause is the error it wrapped, down to the root.
function causeChain(error: unknown): string {
  const parts: string[] = [];
  let current: unknown = error;
  while (current instanceof Error) {
    parts.push(String(current));
    current = current.cause; // undefined at the root, which ends the loop
  }
  return parts.join(" <- ");
}

function importLine(text: string, lineNo: number): void {
  try {
    const line = parseSupplierLine(text, lineNo, "S-1002");
    console.log(`line ${lineNo}: ${line.quantity} x ${line.sku} at ${line.unitPrice}`);
  } catch (error: unknown) {
    console.log(causeChain(error));
    if (error instanceof AppError && error.code === "INVALID_INPUT") {
      // the code decides, not the message text
      console.log(`skipped line ${lineNo} (${error.code}, retryable ${error.retryable})`);
    } else {
      throw error; // not a failure this code knows: pass it on (Section 1.7.3)
    }
  }
}

importLine("MUG-1;3;4.50", 2);
importLine("HAT-2;1;12,50", 3);

const invalid = new ValidationError("order has no lines");
console.log(invalid instanceof ValidationError, invalid instanceof AppError,
  invalid instanceof Error); // instanceof follows the prototype chain
const lookAlike = { name: "ValidationError", message: "order has no lines" };
console.log(Error.isError(invalid), Error.isError(lookAlike));
