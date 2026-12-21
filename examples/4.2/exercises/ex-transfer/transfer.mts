// file: examples/4.2/exercises/ex-transfer/transfer.mts
// Sends a 64 MB ArrayBuffer to a worker twice and times each round trip.
// Run alone, without the sandbox's NODE_OPTIONS: env -u NODE_OPTIONS node <this file>
import { Worker } from "node:worker_threads";

const worker = new Worker(new URL("./sink-worker.mts", import.meta.url));

function roundTrip(send: (buffer: ArrayBuffer) => void): Promise<[number, number]> {
  const buffer = new ArrayBuffer(64 * 1024 * 1024);
  return new Promise((resolve) => {
    const started = performance.now();
    worker.once("message", () => {
      resolve([Math.round(performance.now() - started), buffer.byteLength]);
    });
    send(buffer);
  });
}

await roundTrip((buffer) => worker.postMessage(buffer.slice(0, 8))); // warm-up
const [copyMs, copyLength] = await roundTrip((buffer) => {
  worker.postMessage(buffer); // copies: the buffer stays usable here
});
console.log(`copy: ${copyMs} ms, byteLength after: ${copyLength}`);

const [sendMs, sendLength] = await roundTrip((buffer) => {
  // TODO: change this call so the buffer is moved, not copied.
  worker.postMessage(buffer);
});
console.log(`send: ${sendMs} ms, byteLength after: ${sendLength}`);
await worker.terminate();
