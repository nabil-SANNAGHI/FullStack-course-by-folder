// file: examples/4.2/transfer.mts (copy, then move, a 200 MB ArrayBuffer)
import { Worker } from "node:worker_threads";

const worker = new Worker(new URL("./w-transfer.mts", import.meta.url));
type Reply = { bytes: number; first: number };

function roundTrip(buffer: ArrayBuffer, transfer: ArrayBuffer[]): Promise<number> {
  return new Promise((resolve) => {
    const start = performance.now();
    worker.once("message", (reply: Reply) => {
      const ms = performance.now() - start;
      console.log("  worker saw", reply.bytes, "bytes, first byte", reply.first);
      resolve(ms);
    });
    worker.postMessage(buffer, transfer);
    const posted = (performance.now() - start).toFixed(0);
    console.log("  postMessage returned after", posted, "ms");
  });
}

const size = 200 * 1024 * 1024;
const copied = new ArrayBuffer(size);
new Uint8Array(copied)[0] = 7;
console.log("copy:");
console.log("  round trip", (await roundTrip(copied, [])).toFixed(0), "ms");
console.log("  main byteLength after:", copied.byteLength);

const moved = new ArrayBuffer(size);
const view = new Uint8Array(moved);
view[0] = 7;
console.log("transfer:");
console.log("  round trip", (await roundTrip(moved, [moved])).toFixed(0), "ms");
console.log("  main byteLength after:", moved.byteLength, "| view.length:", view.length);

try {
  worker.postMessage(moved);
} catch (e) {
  console.log("post again ->", (e as Error).name, "|", (e as Error).message);
}
try {
  worker.postMessage(new ArrayBuffer(8), [{} as ArrayBuffer]);
} catch (e) {
  console.log("bad list ->", (e as Error).name, "|", (e as Error).message);
}

const c = new Uint8Array([1, 2, 3]);
worker.postMessage(c, [c.buffer]);
console.log("small view after listing c.buffer: c.length", c.length);
await worker.terminate();
