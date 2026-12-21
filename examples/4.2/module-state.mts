// file: examples/4.2/module-state.mts (does a worker share the counter module?)
import { Worker } from "node:worker_threads";
import { bump } from "./counter.mts";

bump();
const worker = new Worker(new URL("./w-state.mts", import.meta.url));
worker.on("message", (m) => {
  console.log(m);
  console.log(`main counter: ${bump()}`);
});
