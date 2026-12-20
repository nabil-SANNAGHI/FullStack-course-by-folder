// file: examples/4.2/hello-worker.mts (create a worker, pass data, read its answer)
import { Worker, isMainThread, parentPort, threadId } from "node:worker_threads";

console.log("main:", { isMainThread, threadId, parentPort });
const order = { sku: "A-1", qty: 3 };
const worker = new Worker(new URL("./w-hello.mts", import.meta.url), {
  workerData: order,
});
worker.on("online", () => console.log("event online"));
worker.on("message", (m) => console.log("event message", m));
worker.on("error", (e) => console.log("event error", e));
worker.on("exit", (code) => {
  console.log("event exit", code, "threadId now", worker.threadId);
  console.log("main still has", order);
});
