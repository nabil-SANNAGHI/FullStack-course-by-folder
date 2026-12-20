// file: acme-orders/server/src/workers/price-worker.mts
// A worker thread: prices batches of orders with the core's pricer.
import { parentPort, workerData } from "node:worker_threads";
import { createPricer } from "acme-orders";
import type { PricedLine, PricingPolicy } from "acme-orders";

export interface PriceRequest {
  readonly id: number;
  readonly orders: readonly (readonly PricedLine[])[];
}

export type PriceReply =
  | { readonly id: number; readonly totals: Float64Array }
  | { readonly id: number; readonly error: { name: string; message: string } };

const port = parentPort;
if (port === null) throw new Error("run this file as a worker thread");

// Functions cannot cross the thread boundary (Section 4.2.5), so the pricer is
// built here from the policy, which is plain data.
const price = createPricer(workerData as PricingPolicy, {
  now: () => Date.now(),
  log: () => {},
});

port.on("message", (request: PriceRequest) => {
  try {
    const totals = new Float64Array(request.orders.length);
    request.orders.forEach((lines, i) => {
      totals[i] = price(lines).total.amountMinor;
    });
    const reply: PriceReply = { id: request.id, totals };
    port.postMessage(reply, [totals.buffer]); // moved, not copied (Section 4.2.6)
  } catch (cause) {
    // A bad line fails this job; the worker stays alive for the next one.
    const e = cause instanceof Error ? cause : new Error(String(cause));
    const error = { name: e.name, message: e.message };
    const reply: PriceReply = { id: request.id, error };
    port.postMessage(reply);
  }
});
