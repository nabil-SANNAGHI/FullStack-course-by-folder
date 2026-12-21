// file: examples/4.2/clone-cost.mts (the sender pays for the copy)
import { Worker } from "node:worker_threads";

const worker = new Worker(new URL("./w-idle.mts", import.meta.url));
for (const n of [2_000, 20_000, 200_000]) {
  const orders = Array.from({ length: n }, (_, id) => ({ id, sku: `A-${id}`, qty: 1 }));
  const start = performance.now();
  worker.postMessage(orders); // returns after the value is serialized
  console.log(`${n} orders: postMessage returned after`,
    (performance.now() - start).toFixed(1), "ms");
}
void worker.terminate();
