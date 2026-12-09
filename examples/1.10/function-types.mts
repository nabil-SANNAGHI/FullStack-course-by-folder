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

const orders: Order[] = [{ id: "o-1", totalMinor: 4000 }, { id: "o-2", totalMinor: 900 }];
const seen: number[] = [];
orders.forEach((order) => seen.push(order.totalMinor)); // push returns a number
const callback: (order: Order) => void = (order) => order.totalMinor;

const describe = (order: Order): string => `${order.id}: ${order.totalMinor}`;
const handlePlaced: (order: PlacedOrder) => string = describe; // accepts more: fine

reveal(seen.push(1));
reveal(callback({ id: "o-3", totalMinor: 1 }));
reveal(join);

console.log(price(orders[0]!, 250), price(orders[1]!), flat(orders[0]!));
console.log(join("-", "a", "b", "c"), join("-"));
console.log(seen, handlePlaced({ id: "o-4", totalMinor: 7, placedAt: "2026-12-09" }));
