// file: examples/4.4/solutions/ex-gone/cancel.mts
import { finished } from "node:stream";
import type { Writable } from "node:stream";
import {
  exportOrders,
} from "../../../../acme-orders/server/src/export/export-orders.mts";
import type { Order } from "../../../../acme-orders/src/index.mts";

export async function exportWhileConnected(
  orders: AsyncIterable<Order>,
  sink: Writable,
  client: Writable,
): Promise<void> {
  const controller = new AbortController();
  // finished() calls back when the client ends, fails or closes; abort either way.
  const stopWatching = finished(client, () => controller.abort());
  try {
    await exportOrders(orders, sink, { batchSize: 10, signal: controller.signal });
  } finally {
    stopWatching();
  }
}
