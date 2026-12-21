// file: examples/4.2/w-grow.mts (a worker that idles, or allocates until it is stopped)
import { parentPort, resourceLimits, workerData } from "node:worker_threads";

if (workerData === "idle") {
  parentPort?.on("message", () => {});
  parentPort?.postMessage(resourceLimits);
} else {
  const keep: number[][] = [];
  for (;;) {
    keep.push(new Array<number>(10_000).fill(1));
    parentPort?.postMessage(Math.round(process.memoryUsage().heapUsed / 1048576));
  }
}
