// file: examples/4.8/error-kinds.mts
// Four thrown values, sorted by who can fix them, and what a cause survives.
import { AppError, ValidationError } from "../../acme-orders/src/lib/errors.mts";

type Kind = "operational" | "programmer";

// Sample rule for this book: an AppError is a failure we named in advance.
function classify(thrown: unknown): Kind {
  return thrown instanceof AppError ? "operational" : "programmer";
}

function readName(): string {
  const order: { customer?: { name: string } } = {};
  return order.customer!.name; // a real TypeError: customer is undefined
}

const supplier = new Error("connect ECONNREFUSED"); // stands in for a socket error
const thrown: unknown[] = [
  new ValidationError("quantity must be positive"),
  new AppError("SUPPLIER_UNAVAILABLE", "supplier down", {
    cause: supplier,
    retryable: true,
  }),
  (() => { try { return readName(); } catch (e) { return e; } })(),
  "out of stock",
];

for (const value of thrown) {
  const isError = Error.isError(value);
  const code = value instanceof AppError ? `${value.code} retry=${value.retryable}` : "-";
  console.log(classify(value), "|", isError ? (value as Error).name : typeof value,
    "|", code, "| stack:", isError && typeof (value as Error).stack === "string");
}

const wrapped = thrown[1] as AppError;
console.log("cause kept", wrapped.cause === supplier);
console.log("JSON plain", JSON.stringify(supplier));
console.log("JSON AppError", JSON.stringify(wrapped));
console.log("own names", Object.getOwnPropertyNames(wrapped).join(","));
for (const key of ["message", "stack", "cause", "code"]) {
  console.log(`${key} enumerable`, wrapped.propertyIsEnumerable(key));
}
console.log("TypeError:", (thrown[2] as Error).message);
