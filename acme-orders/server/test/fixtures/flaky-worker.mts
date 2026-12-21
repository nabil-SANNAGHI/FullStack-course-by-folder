// file: acme-orders/server/test/fixtures/flaky-worker.mts
// A misbehaving pricing worker for the pool's tests. The job is a name, not orders.
import { parentPort, resourceLimits } from "node:worker_threads";
import type { FrameRequest, PriceReply } from "../../src/workers/price-worker.mts";

const port = parentPort;
if (port === null) throw new Error("run this file as a worker thread");

type Job = { id: number; orders: unknown } | FrameRequest;

port.on("message", (request: Job) => {
  if ("frame" in request) {
    // A frame that starts with 0xff crashes; any other is answered with its size.
    if (new Uint8Array(request.frame)[0] === 0xff) throw new TypeError("flaky crashed");
    const size = Float64Array.of(request.frame.byteLength);
    const reply: PriceReply = { id: request.id, totals: size };
    port.postMessage(reply, [size.buffer]);
    return;
  }
  if (request.orders === "crash") throw new TypeError("flaky worker crashed");
  // "limits": answer with the heap limit this thread was started with.
  const totals = Float64Array.of(resourceLimits.maxOldGenerationSizeMb ?? -1);
  const reply: PriceReply = { id: request.id, totals };
  port.postMessage(reply, [totals.buffer]);
});
