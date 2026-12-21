// file: examples/4.4/exercises/ex-gone/cancel.mts
// Exercise 6 (Sections 4.4.7, 4.4.8 and 4.4.10): stop an export when the client is gone.
// `client` is a stream for the connection the `sink` sends to: when it closes, the
// export must stop pulling orders and reject with an AbortError. Use an AbortController,
// `finished` on the client, and the `signal` option of exportOrders.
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
  void client; // wrong: the client's end is never watched
  await exportOrders(orders, sink, { batchSize: 10 });
}
