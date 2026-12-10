// file: examples/1.12/guards.mts
// A type guard, an assertion function, and the guard TypeScript infers by itself.
type Line = { sku: string; quantity: number };

function reveal(_value: unknown): void {}

// A record is an object that is not null and not an array (Section 1.4.2's checks).
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLine(value: unknown): value is Line {
  return (
    isRecord(value) &&
    typeof value["sku"] === "string" &&
    typeof value["quantity"] === "number"
  );
}

function describe(input: unknown): string {
  if (isLine(input)) {
    reveal(input);
    return `${input.sku} x ${input.quantity}`;
  }
  reveal(input);
  return "not a line";
}

function assertLine(value: unknown): asserts value is Line {
  if (!isLine(value)) throw new TypeError("not a line");
}

function assertTrue(condition: boolean, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const first: unknown = JSON.parse('{"sku":"MUG","quantity":2}');
assertLine(first);
reveal(first);
console.log(first.quantity * 2);

const maybe: number | undefined = JSON.parse("3");
assertTrue(maybe !== undefined, "no number");
reveal(maybe);

console.log(describe(JSON.parse('{"sku":"MUG","quantity":2}')));
console.log(describe(JSON.parse('{"sku":"MUG"}')));
try {
  assertLine(JSON.parse("[]"));
} catch (error) {
  console.log(error instanceof Error ? error.message : "?");
}

const numbers = [1, undefined, 2];
const defined = numbers.filter((n) => n !== undefined);
const truthy = numbers.filter((n) => n);
reveal(defined);
reveal(truthy);
console.log(defined, truthy);
