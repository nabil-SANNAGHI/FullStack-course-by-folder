// file: acme-orders/server/src/stream/price-stream.mts
// Pricing as a stream stage (Chapter 4.4). The stage calls back only after the pool
// has answered for a batch, so at most one batch is ever in the pool's queue.
import { Transform } from "node:stream";
import { encodeOrders, toFrame } from "../codec/order-frame.mts";
import type { FrameOrder } from "../codec/order-frame.mts";
import type { PricePool } from "../workers/price-pool.mts";

export interface PricedOrder {
  readonly id: string;
  readonly totalMinor: number;
}

export function priceStream(pool: PricePool, batchSize = 100): Transform {
  if (!Number.isInteger(batchSize) || batchSize < 1) {
    throw new RangeError("batchSize must be a positive integer");
  }
  let batch: FrameOrder[] = [];

  async function price(stage: Transform, orders: FrameOrder[]): Promise<void> {
    // encodeOrders makes an exactly sized buffer; the pool takes it (Section 4.3.10).
    const totals = await pool.runFrame(toFrame(encodeOrders(orders)));
    orders.forEach((order, i) => {
      const totalMinor = totals[i];
      if (totalMinor === undefined) throw new Error(`no total for order ${order.id}`);
      stage.push({ id: order.id, totalMinor } satisfies PricedOrder);
    });
  }

  return new Transform({
    objectMode: true,
    transform(order: FrameOrder, _encoding, callback) {
      batch.push(order);
      if (batch.length < batchSize) {
        callback();
        return;
      }
      const full = batch;
      batch = [];
      // No callback until the pool answers: that wait is the backpressure.
      price(this, full).then(() => callback(), callback);
    },
    flush(callback) {
      if (batch.length === 0) {
        callback();
        return;
      }
      price(this, batch).then(() => callback(), callback);
    },
  });
}
