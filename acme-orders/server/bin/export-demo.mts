// file: acme-orders/server/bin/export-demo.mts
// Usage: env -u NODE_OPTIONS node server/bin/export-demo.mts memory|stream [orders]
// One mode per process, so the heap of one run does not leak into the other.
import { Writable } from "node:stream";
import { Order, exportOrdersCsv, orderId, sku, tenantId } from "acme-orders";
import { exportOrders } from "../src/export/export-orders.mts";

const mode = process.argv[2];
const count = Number(process.argv[3] ?? "200000");
if (mode !== "memory" && mode !== "stream") {
  throw new Error("usage: export-demo.mts memory|stream [orders]");
}

function makeOrder(i: number): Order {
  const order = new Order(orderId(`A-${i}`), tenantId("t1"), "EUR");
  order.addLine({ sku: sku("PEN"), quantity: (i % 5) + 1, unitPriceMinor: 100 });
  return order;
}
function* orders(): Generator<Order> {
  for (let i = 0; i < count; i++) yield makeOrder(i);
}

// Counts bytes and samples the heap at each write: the peak is "at write time".
let bytes = 0;
let peak = 0;
const sink = new Writable({
  write(chunk: Buffer, _encoding, callback) {
    bytes += chunk.length;
    peak = Math.max(peak, process.memoryUsage().heapUsed);
    callback();
  },
});

const t0 = performance.now();
if (mode === "memory") {
  const all = [...orders()]; // every order alive at once
  const csv = await exportOrdersCsv(all); // one string for the whole file
  await new Promise((resolve) => sink.end(csv, () => resolve(undefined)));
} else {
  await exportOrders(orders(), sink, { batchSize: 500 });
}
const mib = (peak / 1024 / 1024).toFixed(0);
const ms = Math.round(performance.now() - t0);
console.log(`${mode}: ${count} orders, ${bytes} bytes, peak ${mib} MiB, ${ms} ms`);
