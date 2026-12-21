// file: examples/4.3/exercises/ex-checksum/check-checksum.mjs
// Usage (repository root): node examples/4.3/exercises/ex-checksum/check-checksum.mjs
// Solution: SOLUTION=1, same command (checks examples/4.3/solutions/ex-checksum/).
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir =
  process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-checksum` : here;
const { encode, decode } = await import(pathToFileURL(`${dir}/codec.mts`).href);

const ok = [];
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok.push(pass);
};
const attempt = (fn) => {
  try {
    return fn();
  } catch (error) {
    return error;
  }
};
const order = { id: "A-12", lines: [{ sku: "KB", quantity: 2, unitPriceMinor: 4999 }] };
const good = encode(order);
test("a clean frame round-trips", decode(good).orders[0]?.id === "A-12");
test("last 4 bytes are the byte sum of the body", good.readUInt32BE(good.length - 4)
  === good.subarray(4, good.length - 4).reduce((a, b) => a + b, 0));

let rejected = 0;
for (let at = 4; at < good.length; at += 1) {
  for (let bit = 0; bit < 8; bit += 1) {
    const bad = Buffer.from(good);
    bad[at] = (bad[at] ?? 0) ^ (1 << bit);
    const result = attempt(() => decode(bad));
    if (result instanceof Error && result.name === "FrameError") rejected += 1;
  }
}
const total = (good.length - 4) * 8;
console.log(`flipped bits rejected: ${rejected} of ${total}`);
test("every flipped bit after the length prefix is rejected", rejected === total);

// What the sum does not protect (reported, never a pass condition):
const swapped = Buffer.from(good);
swapped.write("A-21", 6, "utf8"); // "12" and "21" have the same byte sum
const swap = attempt(() => decode(swapped));
console.log("two characters swapped:", swap instanceof Error
  ? `rejected (${swap.message})` : `accepted as ${swap.orders[0]?.id}`);
const header = Buffer.from(good);
header[2] = (header[2] ?? 0) ^ 0x01; // length prefix grows by 256
const length = attempt(() => decode(header));
console.log("length prefix flipped:", length instanceof Error
  ? `rejected (${length.message})`
  : `${length.orders.length} orders, consumed ${length.consumed} of ${header.length}`);

const run = spawnSync(process.execPath, ["--test", `${dir}/codec.test.mts`], {
  encoding: "utf8",
  timeout: 30_000,
});
const count = (name) =>
  Number(new RegExp(`^ℹ ${name} (\\d+)`, "m").exec(run.stdout)?.[1]);
console.log(`your tests: ${count("pass")} pass, ${count("fail")} fail`);
test("at least 4 tests pass and none fail",
  count("pass") >= 4 && count("fail") === 0);
if (ok.every(Boolean)) {
  console.log("PASS: a flipped bit in the body is rejected");
} else {
  console.log("FAIL: append a u32 byte sum and reject a mismatch");
  process.exitCode = 1;
}
