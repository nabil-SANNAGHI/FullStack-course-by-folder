// file: examples/4.4/exercises/ex-window/check-window.mjs
// Usage (repository root): node examples/4.4/exercises/ex-window/check-window.mjs
// Solution: SOLUTION=1, same command (checks examples/4.4/solutions/ex-window).
// Opens no port; starts a pool of 2 worker threads and closes it in finally.
import { Readable, Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-window` : here;
const root = `${here}/../../../../acme-orders/server/src`;
const { priceWindow } = await import(pathToFileURL(`${dir}/window-stream.mts`).href);
const poolUrl = pathToFileURL(`${root}/workers/price-pool.mts`).href;
const { createPricePool } = await import(poolUrl);

const policy = {
  currency: "EUR",
  promotions: [],
  shippingMinor: 500,
  freeShippingFromMinor: 5000,
};
const lines = (i) => [{ sku: "MUG", quantity: (i % 5) + 1, unitPriceMinor: 1250 }];
const orders = Array.from({ length: 1000 }, (_, i) => ({
  id: `o${i}`,
  currency: "EUR",
  lines: lines(i),
}));
const window = 4;
const pool = createPricePool({ policy, size: 2 });
let outstanding = 0;
let peakOut = 0;
let peakQueued = 0;
// The same pool, with every runFrame call counted while it is unanswered.
const watched = {
  ...pool,
  async runFrame(frame) {
    outstanding += 1;
    peakOut = Math.max(peakOut, outstanding);
    const promise = pool.runFrame(frame);
    peakQueued = Math.max(peakQueued, pool.stats().queued);
    try {
      return await promise;
    } finally {
      outstanding -= 1;
    }
  },
};
const ok = [];
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok.push(pass);
};
try {
  const expected = await pool.run(orders.map((o) => o.lines));
  const got = [];
  const sink = new Writable({
    objectMode: true,
    write(item, _encoding, callback) {
      got.push(item);
      callback();
    },
  });
  await pipeline(Readable.from(orders), priceWindow(watched, window, 10), sink);
  console.log(`window ${window}: peak unanswered ${peakOut}, peak queued ${peakQueued}`);
  test("1000 priced orders", got.length === 1000);
  test("ids in input order", got.every((p, i) => p.id === `o${i}`));
  test("totals equal one pool.run", got.every((p, i) => p.totalMinor === expected[i]));
  test("window is used: peak unanswered is more than 1", peakOut > 1);
  test("window is a limit: peak unanswered <= 4", peakOut <= window);
  test("pool queue stays <= window", peakQueued <= window);
} finally {
  await pool.close();
}
if (ok.every(Boolean)) {
  console.log("PASS: batches overlap, order kept, in flight bounded");
} else {
  console.log("FAIL: keep up to window batches in flight, emit in input order");
  process.exitCode = 1;
}
