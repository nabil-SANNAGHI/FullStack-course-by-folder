// file: examples/1.8/cjs/legacy-report.cts
// The older CommonJS reporting service, using the ES module core through require(esm).
import type { OrderRow } from "./order-totals.mts"; // erased: loads nothing

const totals: unknown = require("./order-totals.mts"); // the namespace object, at once
console.log(totals);

const rows: OrderRow[] = [
  { id: "A-1", totalCents: 1999 },
  { id: "A-2", totalCents: 2500 },
];
if (typeof totals === "object" && totals !== null && "sumCents" in totals) {
  if (typeof totals.sumCents === "function") {
    console.log("total:", totals.sumCents(rows), "cents");
  }
}
// import() also works in CommonJS; it resolves to the same namespace object.
import("./order-totals.mts").then((ns) => {
  console.log("same as import():", ns === totals);
});
