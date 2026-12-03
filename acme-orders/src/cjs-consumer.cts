// file: acme-orders/src/cjs-consumer.cts
// A CommonJS consumer of the core (.cts: always CommonJS). require() of an ES module
// returns its namespace object (require(esm), Section 1.8.5). Run with plain node.
const core: unknown = require("acme-orders"); // require returns any; check it first
const again: unknown = require("acme-orders");
console.log("same object on the second require:", core === again);

if (typeof core === "object" && core !== null && "exportOrdersCsv" in core) {
  const exportOrdersCsv: unknown = core.exportOrdersCsv;
  if (typeof exportOrdersCsv === "function") {
    console.log("exportOrdersCsv is a function");
    // No orders: only the header line. A CommonJS file has no top-level await.
    Promise.resolve(exportOrdersCsv([])).then((csv: unknown) => {
      console.log(`header: ${String(csv).trimEnd()}`);
    });
  }
}
