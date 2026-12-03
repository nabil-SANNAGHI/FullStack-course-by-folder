// file: examples/1.9/clinic-weak-value-fixed.mts
// Fix: the dashboard list keeps ids, so only the WeakMap knows the orders.
import { queryObjects } from "node:v8";
import { OrderRow, TotalCache } from "./total-cache.mts";

const totals = new TotalCache(); // a WeakMap from order to total (Section 1.9.4)
const recentIds: string[] = []; // ids only

function placeOrders(count: number): void {
  for (let i = 0; i < count; i += 1) {
    const order = new OrderRow(`A-${i}`, "placed", [1_250, 500]);
    totals.total(order);
    recentIds.push(order.id); // a string, not a path to the order
  }
}

const live = (): number => queryObjects(OrderRow, { format: "count" });
const before = live();
placeOrders(1_000); // the orders are done; nothing else should keep them
console.log("orders still alive:", live() - before);
