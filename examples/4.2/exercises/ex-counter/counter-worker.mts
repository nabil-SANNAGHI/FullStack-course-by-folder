// file: examples/4.2/exercises/ex-counter/counter-worker.mts
import { workerData } from "node:worker_threads";

const { shared, times } = workerData as { shared: SharedArrayBuffer; times: number };
const counter = new Int32Array(shared);
for (let i = 0; i < times; i += 1) {
  // TODO: this read-modify-write loses updates when workers overlap; fix it.
  counter[0] = (counter[0] ?? 0) + 1;
}
