// file: acme-orders/server/src/workers/price-worker.mts
// A worker thread: prices batches of orders with the core's pricer. A job is either
// arrays of lines (cloned in) or one binary frame (transferred in, Section 4.3.10).
import { parentPort, workerData } from "node:worker_threads";
import { createPricer } from "acme-orders";
import type { PricedLine, PricingPolicy } from "acme-orders";
import { FrameError, decodeOrders } from "../codec/order-frame.mts";

export interface PriceRequest {
  readonly id: number;
  readonly orders: readonly (readonly PricedLine[])[];
}

export interface FrameRequest {
  readonly id: number;
  readonly frame: ArrayBuffer; // an ArrayBuffer, not a Buffer: that is what arrives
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

type Batch = readonly (readonly PricedLine[])[];

function linesOf(request: PriceRequest | FrameRequest): Batch {
  if (!("frame" in request)) return request.orders;
  const { orders, consumed } = decodeOrders(new Uint8Array(request.frame));
  if (consumed !== request.frame.byteLength) throw new FrameError("frame ends early");
  return orders.map((order) => order.lines);
}

port.on("message", (request: PriceRequest | FrameRequest) => {
  try {
    const batch = linesOf(request);
    const totals = new Float64Array(batch.length);
    batch.forEach((lines, i) => {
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
