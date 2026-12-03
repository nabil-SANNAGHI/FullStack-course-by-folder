// file: examples/1.9/clinic-weak-value.mts
// Mistake: a WeakMap-backed cache, plus a "recent orders" list that holds the keys.
import { queryObjects } from "node:v8";
import { OrderRow, TotalCache } from "./total-cache.mts";

const totals = new TotalCache(); // a WeakMap from order to total (Section 1.9.4)
const recent: OrderRow[] = []; // the dashboard's recent orders

function placeOrders(count: number): void {
  for (let i = 0; i < count; i += 1) {
    const order = new OrderRow(`A-${i}`, "placed", [1_250, 500]);
    totals.total(order);
    recent.push(order); // a second, strong path to the key
  }
}

const live = (): number => queryObjects(OrderRow, { format: "count" });
const before = live();
placeOrders(1_000); // the orders are done; nothing else should keep them
console.log("orders still alive:", live() - before);
