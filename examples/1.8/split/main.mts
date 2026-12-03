// file: examples/1.8/split/main.mts
// The entry module. totals.mts is a static import; report.mts loads on first use.
import { totalCents } from "./totals.mts";

const orders = [
  { id: "A-1", totalCents: 1250 },
  { id: "A-2", totalCents: 899 },
];

console.log("total cents:", totalCents(orders));
const { exportReport } = await import("./report.mts"); // becomes its own chunk
console.log(exportReport(orders.map((order) => order.id)));
