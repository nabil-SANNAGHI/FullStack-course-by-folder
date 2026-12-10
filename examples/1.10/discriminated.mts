// A discriminated union: `kind` is the discriminant, a different literal per member.
function reveal(_value: unknown): void {}

type Payment =
  | { kind: "card"; last4: string }
  | { kind: "transfer"; iban: string }
  | { kind: "invoice"; days: number };

function assertNever(value: never): never {
  throw new Error(`unhandled member: ${JSON.stringify(value)}`);
}

function describe(p: Payment): string {
  switch (p.kind) {
    case "card":
      reveal(p);
      return `card ending ${p.last4}`;
    case "transfer":
      return `transfer to ${p.iban}`;
    case "invoice":
      return `invoice due in ${p.days} days`;
    default:
      reveal(p); // every member was handled, so nothing is left
      return assertNever(p);
  }
}

console.log(describe({ kind: "card", last4: "4242" }));
console.log(describe({ kind: "invoice", days: 30 }));
