// file: examples/4.2/w-count.mts (a worker: add 1 to one shared cell a million times)
import { parentPort, workerData } from "node:worker_threads";

const { sab, atomic } = workerData as { sab: SharedArrayBuffer; atomic: boolean };
const cell = new Int32Array(sab);

for (let i = 0; i < 1_000_000; i++) {
  if (atomic) Atomics.add(cell, 0, 1);
  else cell[0] = (cell[0] ?? 0) + 1;
}
parentPort?.postMessage("done");
