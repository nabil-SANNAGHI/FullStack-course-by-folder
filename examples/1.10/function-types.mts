// file: examples/1.10/function-types.mts
function reveal(_value: unknown): void {}

type Order = { id: string; totalMinor: number };
type PlacedOrder = { id: string; totalMinor: number; placedAt: string };

type Pricer = (order: Order, discountMinor?: number) => number;

const price: Pricer = (order, discountMinor = 0) => order.totalMinor - discountMinor;
const flat: Pricer = () => 500; // fewer parameters are fine

function join(separator: string, ...parts: string[]): string {
  return parts.join(separator);
}

const first: Order = { id: "o-1", totalMinor: 4000 };
const second: Order = { id: "o-2", totalMinor: 900 };
const orders: Order[] = [first, second];
const seen: number[] = [];
orders.forEach((order) => seen.push(order.totalMinor)); // push returns a number
const callback: (order: Order) => void = (order) => order.totalMinor;

const describe = (order: Order): string => `${order.id}: ${order.totalMinor}`;
// A `this` parameter comes first, is named this and is erased like other types.
function label(this: Order, prefix: string): string {
  return `${prefix}${this.id}`;
}

const handlePlaced: (order: PlacedOrder) => string = describe; // accepts more: fine

reveal(seen.push(1));
reveal(callback({ id: "o-3", totalMinor: 1 }));
reveal(join);

console.log(price(first, 250), price(second), flat(first), label.call(second, "#"));
console.log(join("-", "a", "b", "c"), join("-"));
console.log(seen, handlePlaced({ id: "o-4", totalMinor: 7, placedAt: "2026-12-09" }));
