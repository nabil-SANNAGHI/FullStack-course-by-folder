// file: examples/1.7/error-basics.mts
// Calls run, which should throw, and prints what it threw. try/catch catches the
// throw (Section 1.1.3; full rules in Section 1.7.3); the caught value is unknown.
function show(label: string, run: () => unknown): void {
  try {
    run();
  } catch (error: unknown) {
    // instanceof Error: true for Error objects; a thrown string is not one
    const kind = error instanceof Error ? "Error object" : typeof error;
    console.log(`${label.padEnd(10)} ${kind.padEnd(12)} ${String(error)}`);
  }
}

const noPrices: number[] = [];
show("reduce", () => noPrices.reduce((sum, price) => sum + price)); // Section 1.2.2
show("toFixed", () => (19.99).toFixed(101)); // toFixed allows 0-100 digits
show("JSON.parse", () => JSON.parse("")); // empty text is not valid JSON
show("TDZ", () => lateTotal); // read before its const line runs (Section 1.1.3)
show("string", () => {
  throw "plain string"; // allowed: any value can be thrown
});
const lateTotal = 0;

const error = new RangeError("quantity must be above 0");
console.log(error.name, "|", error.message); // String(error) joins them with ": "
console.log(error.stack?.split("\n")[0]); // the stack's first line; frames follow
// V8 extras, not in ECMAScript: a function that records a stack on any object, and
// the number of frames a stack keeps
console.log(typeof Error.captureStackTrace, Error.stackTraceLimit);

// AggregateError(errors, message): several errors in one; errors is an array
const both = new AggregateError([new Error("a"), new TypeError("b")], "2 failed");
console.log(String(both), both.errors.length, both.errors.map(String));

// DOMException: the Web platform's error class (abort() uses it, Section 1.7.5)
const stopped = new DOMException("stopped", "AbortError"); // (message, name)
console.log(String(stopped), stopped instanceof Error);
