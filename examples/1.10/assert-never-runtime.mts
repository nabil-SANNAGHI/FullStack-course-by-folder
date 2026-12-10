// file: examples/1.10/assert-never-runtime.mts
// The exhaustiveness check is compile time only: a value from outside can still arrive.
type Payment = { kind: "card"; last4: string } | { kind: "invoice"; days: number };

function assertNever(value: never): never {
  throw new Error(`unhandled member: ${JSON.stringify(value)}`);
}

function describe(p: Payment): string {
  switch (p.kind) {
    case "card":
      return `card ending ${p.last4}`;
    case "invoice":
      return `invoice due in ${p.days} days`;
    default:
      return assertNever(p);
  }
}

// A message from another system: the compiler never saw this value (the cast hides it).
const fromWire = JSON.parse('{"kind":"wire"}') as Payment;
try {
  console.log(describe(fromWire));
} catch (error) {
  console.log(String(error));
}
