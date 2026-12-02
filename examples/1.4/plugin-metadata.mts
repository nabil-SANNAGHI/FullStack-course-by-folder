// file: examples/1.4/plugin-metadata.mts
const auditKey = Symbol("audit"); // a new unique value; "audit" is only its label

// [auditKey]: in a literal uses the symbol itself as the property key
const order = { id: "A-1", status: "placed", [auditKey]: "imported by ops" };

// what a tenant plugin (Section 1.3.8) sees when it lists or serializes the order
console.log(Object.keys(order), JSON.stringify(order));
console.log(order[auditKey], Object.getOwnPropertySymbols(order));

function describe(value: unknown): string {
  if (value === null) return "null"; // typeof would say "object"
  if (Array.isArray(value)) return "array"; // typeof would say "object"
  return typeof value;
}

// JSON.parse returns any (Section 1.3.3), so we store it as unknown[]
const parsed: unknown[] = JSON.parse('[1, "a", null, [2], {"b": 3}, true]');
console.log(parsed.map(describe).join(" "));
