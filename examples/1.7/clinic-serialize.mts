// file: examples/1.7/clinic-serialize.mts
import { AppError, ValidationError } from "./app-error.mts";

const plain = new Error("store down");
const coded = new ValidationError("order has no lines", {
  cause: new RangeError("lines: expected at least 1"),
});

// broken: JSON.stringify copies own enumerable properties only (Section 1.3.2)
console.log("plain:", JSON.stringify(plain));
console.log("coded:", JSON.stringify(coded));

// fix: copy what a log needs into plain data, following the cause chain
interface LogEntry {
  name: string;
  message: string;
  code?: string;
  cause?: LogEntry;
}

function toLogEntry(error: unknown, depth = 0): LogEntry {
  if (!(error instanceof Error)) return { name: "NonError", message: String(error) };
  const entry: LogEntry = { name: error.name, message: error.message };
  if (error instanceof AppError) entry.code = error.code;
  // depth cap: a cause chain that loops back on itself would never end
  if (error.cause !== undefined && depth < 5) {
    entry.cause = toLogEntry(error.cause, depth + 1);
  }
  return entry;
}

console.log(JSON.stringify(toLogEntry(coded), null, 2));
