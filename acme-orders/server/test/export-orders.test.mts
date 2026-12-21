// file: acme-orders/server/test/export-orders.test.mts
import assert from "node:assert/strict";
import { test } from "node:test";
import { Writable } from "node:stream";
import { gunzipSync } from "node:zlib";
import { Order, exportOrdersCsv, orderId, sku, tenantId } from "acme-orders";
import { exportOrders } from "../src/export/export-orders.mts";

// Every seventh id has a comma, so the core's quoting is part of the comparison.
function makeOrder(i: number): Order {
  const id = i % 7 === 0 ? `A,${i}` : `A-${i}`;
  const order = new Order(orderId(id), tenantId("t1"), "EUR");
  order.addLine({ sku: sku("PEN"), quantity: (i % 5) + 1, unitPriceMinor: 100 });
  return order;
}
const makeOrders = (count: number): Order[] =>
  Array.from({ length: count }, (_, i) => makeOrder(i));

// A sink that keeps what it is given and always answers at once.
function collector(): { sink: Writable; bytes: () => Buffer } {
  const chunks: Buffer[] = [];
  const sink = new Writable({
    write(chunk: Buffer, _encoding, callback) {
      chunks.push(chunk);
      callback();
    },
  });
  return { sink, bytes: () => Buffer.concat(chunks) };
}

// "Stalled" means unchanged over 100 turns of the event loop: no clock involved.
async function turns(count: number): Promise<void> {
  for (let i = 0; i < count; i++) await new Promise((r) => setImmediate(r));
}

test("any batch size gives the same text as the core in one call", async () => {
  const orders = makeOrders(10_000);
  const expected = await exportOrdersCsv(orders);
  for (const batchSize of [1, 7, 500, 20_000]) {
    const { sink, bytes } = collector();
    await exportOrders(orders, sink, { batchSize });
    assert.equal(bytes().toString("utf8") === expected, true, `batch ${batchSize}`);
  }
});

test("gzip output starts with 1f8b and unzips to the same text", async () => {
  const orders = makeOrders(2_000);
  const { sink, bytes } = collector();
  await exportOrders(orders, sink, { batchSize: 300, gzip: true });
  assert.equal(bytes().toString("hex", 0, 2), "1f8b");
  assert.equal(gunzipSync(bytes()).toString("utf8"), await exportOrdersCsv(orders));
});

test("a stalled writer holds the source at one batch until aborted", async () => {
  let pulled = 0;
  function* source(): Generator<Order> {
    for (let i = 0; i < 100_000; i++) {
      pulled++;
      yield makeOrder(i);
    }
  }
  let firstWrite: () => void = () => {};
  const written = new Promise<void>((resolve) => (firstWrite = resolve));
  // highWaterMark 1 and a callback that is never called: the sink never takes more.
  const stalled = new Writable({ highWaterMark: 1, write: () => firstWrite() });
  const controller = new AbortController();
  const done = exportOrders(source(), stalled, {
    batchSize: 10,
    signal: controller.signal,
  });
  const rejected = assert.rejects(done, { name: "AbortError" }); // before the abort
  await written;
  await turns(100);
  const first = pulled;
  await turns(100);
  assert.ok(first <= 20, `pulled ${first} orders`);
  assert.equal(pulled, first);
  controller.abort();
  await rejected;
  assert.equal(stalled.destroyed, true);
});

test("an error in the source rejects the export and destroys the sink", async () => {
  function* source(): Generator<Order> {
    for (let i = 0; i < 100; i++) {
      if (i === 25) throw new Error("source failed at order 25");
      yield makeOrder(i);
    }
  }
  const { sink } = collector();
  await assert.rejects(
    exportOrders(source(), sink, { batchSize: 10, gzip: true }),
    /source failed at order 25/,
  );
  assert.equal(sink.destroyed, true);
});
