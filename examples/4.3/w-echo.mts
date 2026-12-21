// file: examples/4.3/w-echo.mts (a worker: describe what arrived)
import { parentPort } from "node:worker_threads";

parentPort?.on("message", (m: unknown) => {
  if (m instanceof ArrayBuffer) {
    const text = Buffer.from(m).toString("utf8");
    parentPort?.postMessage({ kind: "ArrayBuffer", bytes: m.byteLength, text });
    return;
  }
  const v = m as Uint8Array;
  parentPort?.postMessage({
    kind: v.constructor.name,
    isBuffer: Buffer.isBuffer(m),
    length: v.length,
    byteOffset: v.byteOffset,
    bytes: v.buffer.byteLength,
  });
});
