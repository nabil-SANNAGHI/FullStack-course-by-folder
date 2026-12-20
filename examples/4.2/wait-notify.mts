// file: examples/4.2/wait-notify.mts (sleep in Atomics.wait until notified)
import { Worker } from "node:worker_threads";

const sab = new SharedArrayBuffer(4);
const cell = new Int32Array(sab);
const code = `
  const { workerData, parentPort } = require("node:worker_threads");
  const cell = new Int32Array(workerData);
  const t = performance.now();
  const result = Atomics.wait(cell, 0, 0, 5000);
  const ms = Math.round(performance.now() - t);
  parentPort.postMessage({ result, value: Atomics.load(cell, 0), ms });
`;
const worker = new Worker(code, { eval: true, workerData: sab });
worker.once("message", (m: { result: string; value: number; ms: number }) => {
  console.log("worker: wait returned", m.result, "value", m.value, "after", m.ms, "ms");
  void worker.terminate();
});
await new Promise((r) => setTimeout(r, 200));
Atomics.store(cell, 0, 42);
console.log("main: notify woke", Atomics.notify(cell, 0, 1), "waiter");
await new Promise((r) => worker.once("exit", r));

const t = performance.now();
console.log("main: wait on a 42 cell expecting 0 ->", Atomics.wait(cell, 0, 0, 50));
console.log("main: wait expecting 42, timeout 50 ->", Atomics.wait(cell, 0, 42, 50));
console.log("main was blocked", Math.round(performance.now() - t), "ms");
console.log("typeof Atomics.waitAsync:", typeof Atomics.waitAsync);
