// file: examples/4.4/exercises/ex-sink/check-sink.mjs
// Usage (repository root): node examples/4.4/exercises/ex-sink/check-sink.mjs
// Solution: SOLUTION=1, same command (checks examples/4.4/solutions/ex-sink).
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-sink` : here;
const root = `${here}/../../../../acme-orders`;
const { countingSink } = await import(pathToFileURL(`${dir}/sink.mts`).href);
const { Order, exportOrdersCsv, orderId, sku, tenantId } = await import(
  pathToFileURL(`${root}/src/index.mts`).href
);
const { exportOrders } = await import(
  pathToFileURL(`${root}/server/src/export/export-orders.mts`).href
);

const orders = Array.from({ length: 250 }, (_, i) => {
  const order = new Order(orderId(`A-${i}`), tenantId("t1"), "EUR");
  order.addLine({ sku: sku("PEN"), quantity: (i % 5) + 1, unitPriceMinor: 100 });
  return order;
});
const whole = await exportOrdersCsv(orders);

const { sink, stats } = countingSink();
let finalSeen = false;
sink.on("finish", () => {
  finalSeen = stats.closed;
});
await exportOrders(orders, sink, { batchSize: 100 });
console.log(
  `stats ${JSON.stringify(stats)}; whole text ${Buffer.byteLength(whole)} bytes`,
);

const ok = [];
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok.push(pass);
};
test("rows is 250", stats.rows === 250);
test("bytes equals the whole text", stats.bytes === Buffer.byteLength(whole));
test("closed was already true at 'finish'", finalSeen);
if (ok.every(Boolean)) {
  console.log("PASS: the sink counted rows and bytes and closed in final()");
} else {
  console.log("FAIL: count lines, not chunks, and finish the totals in final()");
  process.exitCode = 1;
}
