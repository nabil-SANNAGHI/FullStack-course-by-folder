// file: examples/4.2/w-spin.mts (a worker that computes for 100 ms, then ends)
import { parentPort } from "node:worker_threads";

const end = performance.now() + 100;
while (performance.now() < end) { /* busy */ }
parentPort?.postMessage("done");
