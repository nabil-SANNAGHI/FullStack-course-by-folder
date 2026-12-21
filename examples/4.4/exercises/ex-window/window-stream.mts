// file: examples/4.4/exercises/ex-window/window-stream.mts
// Exercise 5 (Sections 4.4.11 and 4.3.10): price up to `window` batches at once. Output
// keeps the input order, and no more than `window` batches are in flight. Starter:
// one batch at a time, as priceStream in the lab (it ignores `window`).
import { Transform } from "node:stream";
import {
  encodeOrders,
  toFrame,
} from "../../../../acme-orders/server/src/codec/order-frame.mts";
import type {
  FrameOrder,
} from "../../../../acme-orders/server/src/codec/order-frame.mts";
import type {
  PricePool,
} from "../../../../acme-orders/server/src/workers/price-pool.mts";

export interface Priced {
  readonly id: string;
  readonly totalMinor: number;
}

export function priceWindow(
  pool: PricePool,
  window: number,
  batchSize: number,
): Transform {
  let batch: FrameOrder[] = [];

  async function price(stage: Transform, orders: FrameOrder[]): Promise<void> {
    const totals = await pool.runFrame(toFrame(encodeOrders(orders)));
    orders.forEach((order, i) => {
      const totalMinor = totals[i];
      if (totalMinor === undefined) throw new Error(`no total for order ${order.id}`);
      stage.push({ id: order.id, totalMinor } satisfies Priced);
    });
  }

  return new Transform({
    objectMode: true,
    transform(order: FrameOrder, _encoding, callback) {
      batch.push(order);
      if (batch.length < batchSize) return callback();
      const full = batch;
      batch = [];
      price(this, full).then(() => callback(), callback);
    },
    flush(callback) {
      if (batch.length === 0) return callback();
      price(this, batch).then(() => callback(), callback);
    },
  });
}
