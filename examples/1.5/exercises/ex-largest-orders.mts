// Starter for the exercise "Guided: largest orders" (Section 1.5.9). Copy this file
// to examples/1.5/solutions/ex-largest-orders.mts and fix it there.
interface Order {
  readonly id: string;
  readonly totalMinor: number; // integer cents (Section 1.4.5)
}

// Bug 1: sort() reorders the caller's array in place.
// Bug 2: the totals are compared as text, the way sort() compares items without a
// comparator (Section 1.5.2): "4999" comes before "25000" because "4" > "2".
function largestOrders(orders: Order[], count: number): Order[] {
  orders.sort((a, b) => String(b.totalMinor).localeCompare(String(a.totalMinor)));
  return orders.slice(0, count);
}

const dollars = (cents: number): string => `$${(cents / 100).toFixed(2)}`;
const todays: Order[] = [
  { id: "A-1", totalMinor: 25000 },
  { id: "A-2", totalMinor: 4999 },
  { id: "A-3", totalMinor: 100000 },
  { id: "A-4", totalMinor: 25000 },
];
const top = largestOrders(todays, 2);
console.log("top 2:", top.map((o) => `${o.id} ${dollars(o.totalMinor)}`).join(", "));
console.log("caller's list now:", todays.map((o) => o.id).join(" "));
