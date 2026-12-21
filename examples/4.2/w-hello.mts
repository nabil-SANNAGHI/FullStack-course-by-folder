// file: examples/4.2/w-hello.mts (the worker: reads workerData, answers by message)
import { isMainThread, parentPort, threadId, workerData } from "node:worker_threads";

const order = workerData as { sku: string; qty: number };
order.qty = 100; // changes the worker's clone only
parentPort?.postMessage({
  isMainThread,
  threadId,
  sku: order.sku,
  qty: order.qty,
});
