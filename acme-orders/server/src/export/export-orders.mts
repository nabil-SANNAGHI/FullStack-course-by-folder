// file: acme-orders/server/src/export/export-orders.mts
// The orders CSV as a stream (Chapter 4.4): the core builds one string per call, so
// the export calls it once per batch and lets backpressure decide when the next batch
// is built.
import { Readable } from "node:stream";
import type { Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGzip } from "node:zlib";
import { exportOrdersCsv } from "acme-orders";
import type { Order } from "acme-orders";

export interface ExportOptions {
  readonly batchSize?: number;
  readonly gzip?: boolean;
  readonly signal?: AbortSignal;
}

// Yields the header, then the rows of each batch. The core's text for a batch starts
// with the header, so every batch after the first has it cut off.
export async function* csvChunks(
  orders: Iterable<Order> | AsyncIterable<Order>,
  batchSize: number,
): AsyncGenerator<string> {
  if (!Number.isInteger(batchSize) || batchSize < 1) {
    throw new RangeError("batchSize must be a positive integer");
  }
  const header = await exportOrdersCsv([]);
  yield header;
  let batch: Order[] = [];
  for await (const order of orders) {
    batch.push(order);
    if (batch.length === batchSize) {
      yield (await exportOrdersCsv(batch)).slice(header.length);
      batch = [];
    }
  }
  if (batch.length > 0) yield (await exportOrdersCsv(batch)).slice(header.length);
}

// Two explicit calls: pipeline's array form with options does not type-check.
export async function exportOrders(
  orders: Iterable<Order> | AsyncIterable<Order>,
  sink: Writable,
  options: ExportOptions = {},
): Promise<void> {
  const { batchSize = 500, gzip = false, signal } = options;
  const source = Readable.from(csvChunks(orders, batchSize));
  if (gzip) await pipeline(source, createGzip(), sink, { signal });
  else await pipeline(source, sink, { signal });
}
