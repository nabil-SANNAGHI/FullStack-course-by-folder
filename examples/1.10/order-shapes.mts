// file: examples/1.10/order-shapes.mts
// Object types with optional and readonly properties, narrower parameters and tuples.
interface Line {
  readonly sku: string;
  quantity: number;
}
interface OrderRow {
  readonly id: string;
  note?: string; // may be missing
  lines: readonly Line[];
}

function reveal(_value: unknown): void {}

function label(order: { id: string }): string {
  return `order ${order.id}`; // asks for less than OrderRow has, so it accepts more
}

function count(order: OrderRow): [lines: number, units: number] {
  let units = 0;
  for (const line of order.lines) units += line.quantity;
  return [order.lines.length, units];
}

const fixture: OrderRow = { id: "A-1", lines: [{ sku: "pen", quantity: 3 }] };
const [lines, units] = count(fixture);
const stock = new Map([["pen", 40]]); // a Map of string keys and number values
const entries: [sku: string, onHand: number][] = [...stock]; // entries are pairs
reveal(fixture.note);
reveal(count(fixture));
console.log(label(fixture), lines, units, entries, fixture.note);
