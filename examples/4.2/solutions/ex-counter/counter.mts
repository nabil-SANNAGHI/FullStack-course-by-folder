// file: examples/4.2/solutions/ex-counter/counter.mts
// Four workers each add 1 to one shared counter 1,000,000 times.
import { Worker } from "node:worker_threads";

const WORKERS = 4;
const PER_WORKER = 1_000_000;
const shared = new SharedArrayBuffer(4);
const url = new URL("./counter-worker.mts", import.meta.url);

await Promise.all(
  Array.from(
    { length: WORKERS },
    () =>
      new Promise<void>((resolve, reject) => {
        const worker = new Worker(url, { workerData: { shared, times: PER_WORKER } });
        worker.on("error", reject);
        worker.on("exit", () => resolve());
      }),
  ),
);
const total = Atomics.load(new Int32Array(shared), 0);
console.log(`total ${total}, expected ${WORKERS * PER_WORKER}`);
