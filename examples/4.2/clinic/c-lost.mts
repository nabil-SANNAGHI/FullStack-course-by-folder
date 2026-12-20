// file: examples/4.2/clinic/c-lost.mts (case c: lost updates, then the Atomics fix)
import { Worker } from "node:worker_threads";

const sab = new SharedArrayBuffer(4);
const cell = new Int32Array(sab);
const url = new URL("../w-count.mts", import.meta.url);

for (const atomic of [false, true]) {
  Atomics.store(cell, 0, 0);
  const options = { workerData: { sab, atomic } };
  const workers = Array.from({ length: 4 }, () => new Worker(url, options));
  await Promise.all(workers.map((w) => new Promise((done) => w.once("exit", done))));
  console.log(atomic ? "Atomics.add" : "plain +1   ", "total", Atomics.load(cell, 0));
}
