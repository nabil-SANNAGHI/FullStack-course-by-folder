// file: examples/4.4/solutions/ex-window/window-stream.mts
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
  // Started batches, oldest first. Each promise yields its batch's priced orders.
  const inFlight: Promise<Priced[]>[] = [];

  async function price(orders: FrameOrder[]): Promise<Priced[]> {
    const totals = await pool.runFrame(toFrame(encodeOrders(orders)));
    return orders.map((order, i) => {
      const totalMinor = totals[i];
      if (totalMinor === undefined) throw new Error(`no total for order ${order.id}`);
      return { id: order.id, totalMinor };
    });
  }
  function start(orders: FrameOrder[]): void {
    const started = price(orders);
    started.catch(() => undefined); // the error is reported when it is awaited below
    inFlight.push(started);
  }
  async function emitOldest(stage: Transform): Promise<void> {
    const oldest = inFlight.shift();
    if (oldest !== undefined) for (const priced of await oldest) stage.push(priced);
  }

  return new Transform({
    objectMode: true,
    transform(order: FrameOrder, _encoding, callback) {
      batch.push(order);
      if (batch.length < batchSize) return callback();
      start(batch);
      batch = [];
      // Window full: wait for the oldest batch (that keeps the order) before more input.
      if (inFlight.length < window) return callback();
      emitOldest(this).then(() => callback(), callback);
    },
    flush(callback) {
      if (batch.length > 0) start(batch);
      const drain = async (): Promise<void> => {
        while (inFlight.length > 0) await emitOldest(this);
      };
      drain().then(() => callback(), callback);
    },
  });
}
