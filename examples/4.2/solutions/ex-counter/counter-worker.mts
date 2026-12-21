// file: examples/4.2/solutions/ex-counter/counter-worker.mts
import { workerData } from "node:worker_threads";

const { shared, times } = workerData as { shared: SharedArrayBuffer; times: number };
const counter = new Int32Array(shared);
for (let i = 0; i < times; i += 1) {
  Atomics.add(counter, 0, 1); // one indivisible read-modify-write
}
