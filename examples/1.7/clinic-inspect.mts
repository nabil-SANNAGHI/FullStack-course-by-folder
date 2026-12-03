// file: examples/1.7/clinic-inspect.mts
import { AppError, ValidationError } from "./app-error.mts";

// Each line of the cause chain as String(error) prints it: name and message, no paths.
function causeChain(error: unknown): string[] {
  const chain: string[] = [];
  let current: unknown = error;
  while (current !== undefined && chain.length < 5) {
    chain.push(String(current));
    current = current instanceof Error ? current.cause : undefined;
  }
  return chain;
}

// Subclasses first: a ValidationError is also an AppError and an Error.
function kind(error: unknown): string {
  if (error instanceof ValidationError) return `validation, code ${error.code}`;
  if (error instanceof AppError) return `app error, code ${error.code}`;
  if (error instanceof Error) return `other error: ${error.name}`;
  return "not an error";
}

// An import that "stops for no reason": an earlier shutdown aborted its signal.
const shutdown = new AbortController();
shutdown.abort(new Error("shutdown requested"));

function runImport(signal: AbortSignal): void {
  try {
    signal.throwIfAborted();
  } catch (error: unknown) {
    throw new AppError("import stopped", "IMPORT_FAILED", false, { cause: error });
  }
}

try {
  runImport(shutdown.signal);
} catch (error: unknown) {
  console.log(causeChain(error).join("\n  <- "));
  console.log("kind:", kind(error));
  console.log("signal:", shutdown.signal.aborted, String(shutdown.signal.reason));
}
console.log("stack frames kept:", Error.stackTraceLimit); // V8 only; default 10
