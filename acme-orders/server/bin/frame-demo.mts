// file: acme-orders/server/bin/frame-demo.mts
// Usage: node server/bin/frame-demo.mts [workers] [orders] [batch]
// Prices the same orders through run (clone) and runFrame (transfer), twice each.
import { availableParallelism } from "node:os";
import { MessageChannel } from "node:worker_threads";
import { sku } from "acme-orders";
import type { PricedLine, PricingPolicy } from "acme-orders";
import { encodeOrders, toFrame } from "../src/codec/order-frame.mts";
import type { FrameOrder } from "../src/codec/order-frame.mts";
import { createPricePool } from "../src/workers/price-pool.mts";

const workers = Number(process.argv[2] ?? availableParallelism());
const count = Number(process.argv[3] ?? "400000");
const BATCH = Number(process.argv[4] ?? "5000");
const policy: PricingPolicy = {
  currency: "EUR",
  promotions: [],
  shippingMinor: 500,
  freeShippingFromMinor: 5000,
};
const lines: PricedLine[][] = Array.from({ length: count }, (_, i) => [
  { sku: sku("MUG"), quantity: (i % 5) + 1, unitPriceMinor: 1250 },
]);
const framed = (from: number, to: number): FrameOrder[] =>
  lines
    .slice(from, to)
    .map((l, i) => ({ id: `o${from + i}`, currency: "EUR", lines: l }));

const ms = (since: number): number => Math.round(performance.now() - since);
const sumOf = (all: Float64Array[]): number =>
  all.reduce((sum, totals) => sum + totals.reduce((a, b) => a + b, 0), 0);

const pool = createPricePool({ policy, size: workers });
await pool.run(lines.slice(0, 10)); // warm-up: the workers exist before we measure
console.log(`cores ${availableParallelism()}, workers ${workers}, orders ${count}`);

for (const round of [1, 2]) {
  let t0 = performance.now();
  const jobs: Promise<Float64Array>[] = [];
  for (let from = 0; from < count; from += BATCH) {
    jobs.push(pool.run(lines.slice(from, from + BATCH)));
  }
  const viaRun = sumOf(await Promise.all(jobs));
  console.log(`round ${round}: run (clone)      ${ms(t0)} ms, sum ${viaRun}`);

  t0 = performance.now();
  const frames: ArrayBuffer[] = [];
  let bytes = 0;
  for (let from = 0; from < count; from += BATCH) {
    const buf = encodeOrders(framed(from, Math.min(from + BATCH, count)));
    bytes += buf.length;
    frames.push(toFrame(buf));
  }
  const encoded = `encode ${frames.length} frames ${ms(t0)} ms, ${bytes} bytes`;
  console.log(`round ${round}: ${encoded}`);

  t0 = performance.now();
  const viaFrame = sumOf(await Promise.all(frames.map((frame) => pool.runFrame(frame))));
  console.log(`round ${round}: runFrame (move) ${ms(t0)} ms, sum ${viaFrame}`);
  console.log(`round ${round}: sums equal ${viaRun === viaFrame}`);
}

// One batch, on the main thread: bytes and milliseconds per step. JSON and the frame
// hold the same orders (ids included); run sends only the arrays of lines.
const one = lines.slice(0, BATCH);
const time = <T,>(work: () => T): [T, string] => {
  const t0 = performance.now();
  const value = work();
  return [value, (performance.now() - t0).toFixed(2)];
};
const [json, stringifyMs] = time(() => JSON.stringify(framed(0, BATCH)));
const [, parseMs] = time(() => JSON.parse(json));
const [frame, encodeMs] = time(() => encodeOrders(framed(0, BATCH)));
const frameBytes = frame.length; // read it now: a transfer empties the buffer
const [, cloneMs] = time(() => structuredClone(one));
const { port1, port2 } = new MessageChannel();
const [, postMs] = time(() => port1.postMessage(one));
const exact = toFrame(frame);
const [, moveMs] = time(() => port1.postMessage(exact, [exact]));
port1.close();
port2.close();
console.log(`one batch of ${BATCH}: JSON ${json.length} B, frame ${frameBytes} B`);
console.log(`JSON.stringify ${stringifyMs} ms, JSON.parse ${parseMs} ms`);
console.log(`frame encode ${encodeMs} ms, structuredClone ${cloneMs} ms`);
console.log(`postMessage of the arrays ${postMs} ms, of the frame ${moveMs} ms`);
await pool.close();
