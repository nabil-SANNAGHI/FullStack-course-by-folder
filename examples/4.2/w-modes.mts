// file: examples/4.2/w-modes.mts (a worker that ends in the way workerData names)
import { parentPort, workerData } from "node:worker_threads";

const mode = workerData as string;

function recurse(n: number): number {
  return recurse(n + 1) + 1;
}

if (mode === "ok") parentPort?.postMessage("done");
if (mode === "throw") throw new TypeError("boom in worker");
if (mode === "reject") await Promise.reject(new Error("rejected in worker"));
if (mode === "exit3") process.exit(3);
if (mode === "stack") recurse(0);
if (mode === "spin") for (;;) { /* runs until terminate() */ }
