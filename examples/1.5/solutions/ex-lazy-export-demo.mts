// file: examples/1.5/solutions/ex-lazy-export-demo.mts
// The starter's export of 20 lines, now counting the orders the pipeline pulls
import type { OrderRow } from "./ex-lazy-export.mts";
import { exportFirst, readOrders } from "./ex-lazy-export.mts";

let read = 0; // how many orders were pulled from the source
function* counted(source: Iterable<OrderRow>): Generator<OrderRow, void, undefined> {
  for (const row of source) {
    read += 1;
    yield row;
  }
}

const lines = exportFirst(counted(readOrders(100000)), 20);
console.log("lines:", lines.length, "last:", lines.at(-1), "orders read:", read);
