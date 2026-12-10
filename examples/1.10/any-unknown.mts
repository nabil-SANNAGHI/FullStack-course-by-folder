// file: examples/1.10/any-unknown.mts
function reveal(_value: unknown): void {}

const proto = { greet: "hi" };
const parsed = JSON.parse('{"sku":"pen","quantity":"12"}'); // the library says: any
reveal(parsed);
reveal(parsed.quantity); // a property read from an `any` is `any` again
reveal(Object.create(proto));
const row: { sku: string; quantity: number } = parsed; // accepted: `any` fits anywhere
console.log(row.sku, typeof row.quantity);

function countAny(input: any): number {
  return input.items.length; // no check: the compiler trusts you
}

function countUnknown(input: unknown): string {
  if (
    typeof input === "object" &&
    input !== null &&
    "items" in input &&
    Array.isArray(input.items)
  ) {
    return `${input.items.length} items`; // every check above opened the parcel
  }
  return "not an order";
}

console.log(countUnknown({ items: [1, 2] }));
console.log(countUnknown("oops"));
try {
  console.log(countAny("oops"));
} catch (error) {
  console.log(String(error));
}
