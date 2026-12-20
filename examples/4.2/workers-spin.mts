// file: examples/4.2/workers-spin.mts (the same four busy loops on four threads)
import { Worker } from "node:worker_threads";

const start = performance.now();
const url = new URL("./w-spin.mts", import.meta.url);
const jobs = [1, 2, 3, 4].map(() => new Promise<void>((resolve, reject) => {
  const worker = new Worker(url);
  worker.on("message", () => resolve());
  worker.on("error", reject);
}));
await Promise.all(jobs);
console.log(`4 workers, spin 100 each: ${Math.round(performance.now() - start)} ms`);
