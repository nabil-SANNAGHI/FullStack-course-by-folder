// file: examples/4.2/exercises/ex-clone/echo-worker.mts
import { parentPort } from "node:worker_threads";

parentPort?.on("message", (value: unknown) => {
  parentPort?.postMessage(value);
});
