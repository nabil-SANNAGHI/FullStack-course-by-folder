// file: examples/4.2/solutions/ex-transfer/sink-worker.mts
import { parentPort } from "node:worker_threads";

parentPort?.on("message", (buffer: ArrayBuffer) => {
  parentPort?.postMessage(buffer.byteLength);
});
