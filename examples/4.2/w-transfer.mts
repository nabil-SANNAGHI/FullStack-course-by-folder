// file: examples/4.2/w-transfer.mts (a worker: report what arrived)
import { parentPort } from "node:worker_threads";

parentPort?.on("message", (buffer: ArrayBuffer) => {
  const first = new Uint8Array(buffer)[0];
  parentPort?.postMessage({ bytes: buffer.byteLength, first });
});
