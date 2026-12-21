// file: examples/4.2/shared-counter.mts (four workers, one cell: plain and atomic)
import { Worker } from "node:worker_threads";

async function run(atomic: boolean): Promise<void> {
  const sab = new SharedArrayBuffer(4);
  const cell = new Int32Array(sab);
  const start = performance.now();
  const url = new URL("./w-count.mts", import.meta.url);
  const options = { workerData: { sab, atomic } };
  const inner: number[] = [];
  const workers = Array.from({ length: 4 }, () => {
    const w = new Worker(url, options);
    w.once("message", (loopMs: number) => inner.push(loopMs));
    return w;
  });
  await Promise.all(workers.map((w) => new Promise((done) => w.once("exit", done))));
  const ms = (performance.now() - start).toFixed(0);
  const kind = atomic ? "Atomics.add" : "plain +1  ";
  const total = Atomics.load(cell, 0);
  const lost = 4_000_000 - total;
  console.log(kind, "got", total, "of 4000000, lost", lost, "|", ms, "ms wall");
  console.log("           loop inside each worker:", inner.join(", "), "ms");
}

console.log("typeof SharedArrayBuffer:", typeof SharedArrayBuffer);
await run(false);
await run(true);
