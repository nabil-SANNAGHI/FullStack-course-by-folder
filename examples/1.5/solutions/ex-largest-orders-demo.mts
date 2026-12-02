// file: examples/1.5/solutions/ex-largest-orders-demo.mts
// The starter's data and prints, run against the fixed largestOrders
import type { Order } from "./ex-largest-orders.mts";
import { largestOrders } from "./ex-largest-orders.mts";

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
