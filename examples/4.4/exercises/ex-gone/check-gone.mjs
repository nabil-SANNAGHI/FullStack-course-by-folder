// file: examples/4.4/exercises/ex-gone/check-gone.mjs
// Usage (repository root): node examples/4.4/exercises/ex-gone/check-gone.mjs
// Solution: SOLUTION=1, same command (checks examples/4.4/solutions/ex-gone).
import { PassThrough, Writable } from "node:stream";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-gone` : here;
const root = `${here}/../../../../acme-orders`;
const { exportWhileConnected } = await import(pathToFileURL(`${dir}/cancel.mts`).href);
const { Order, orderId, sku, tenantId } = await import(
  pathToFileURL(`${root}/src/index.mts`).href
);

let pulled = 0;
async function* source() {
  for (let i = 0; i < 100_000; i++) {
    pulled += 1;
    const order = new Order(orderId(`A-${i}`), tenantId("t1"), "EUR");
    order.addLine({ sku: sku("PEN"), quantity: 1, unitPriceMinor: 100 });
    yield order;
  }
}

const client = new PassThrough();
let written = 0;
let pulledAtGone = -1;
const sink = new Writable({
  write(_chunk, _encoding, callback) {
    written += 1;
    if (written === 3) {
      pulledAtGone = pulled; // the client goes away here; the sink does not notice
      client.destroy();
    }
    setImmediate(callback);
  },
});
let outcome = "resolved";
try {
  await exportWhileConnected(source(), sink, client);
} catch (error) {
  outcome = error.name;
}
await new Promise((resolve) => setTimeout(resolve, 100)); // let a stray pull show up
console.log(`outcome ${outcome}; client gone after ${pulledAtGone} pulled`);
console.log(`pulled at the end ${pulled}; writes ${written}`);
const ok = [];
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok.push(pass);
};
test("the export rejected with AbortError", outcome === "AbortError");
test("at most 20 more orders pulled after the client went", pulled - pulledAtGone <= 20);
if (ok.every(Boolean)) {
  console.log("PASS: the export stopped when the client went away");
} else {
  console.log("FAIL: abort the export when the client closes");
  process.exitCode = 1;
}
