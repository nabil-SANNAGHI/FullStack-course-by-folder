// file: examples/4.1/clinic/order-test.mts
// usage: node order-test.mts <broken|fixed>; exit code 1 means the check failed
import assert from "node:assert/strict";

const fixed = process.argv[2] === "fixed";
const seen: string[] = [];

const timer = new Promise<void>((resolve) => {
  setTimeout(() => { seen.push("timeout"); resolve(); }, 0);
});
const immediate = new Promise<void>((resolve) => {
  setImmediate(() => { seen.push("immediate"); resolve(); });
});

if (fixed) {
  await Promise.all([timer, immediate]); // wait for both events
  assert.deepEqual([...seen].sort(), ["immediate", "timeout"]);
} else {
  await Promise.all([timer, immediate]);
  assert.deepEqual(seen, ["immediate", "timeout"]); // asserts an order
}
console.log("ok");
