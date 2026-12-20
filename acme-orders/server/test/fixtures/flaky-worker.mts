// file: acme-orders/server/test/fixtures/flaky-worker.mts
// A misbehaving pricing worker for the pool's tests. The job is a name, not orders.
import { parentPort, resourceLimits } from "node:worker_threads";
import type { PriceReply } from "../../src/workers/price-worker.mts";

const port = parentPort;
if (port === null) throw new Error("run this file as a worker thread");

port.on("message", (request: { id: number; orders: unknown }) => {
  if (request.orders === "crash") throw new TypeError("flaky worker crashed");
  // "limits": answer with the heap limit this thread was started with.
  const totals = Float64Array.of(resourceLimits.maxOldGenerationSizeMb ?? -1);
  const reply: PriceReply = { id: request.id, totals };
  port.postMessage(reply, [totals.buffer]);
});
