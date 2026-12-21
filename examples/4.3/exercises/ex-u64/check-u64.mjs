// file: examples/4.3/exercises/ex-u64/check-u64.mjs
// Usage (repository root): node examples/4.3/exercises/ex-u64/check-u64.mjs
// Solution: SOLUTION=1, same command (checks examples/4.3/solutions/ex-u64/).
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-u64` : here;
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
const order = (price) => ({
  id: "A-2",
  lines: [{ sku: "X", quantity: 1, unitPriceMinor: price }],
});
const big = 2n ** 63n + 5n;
const bytes = attempt(() => encode(order(big)));
const hex = bytes instanceof Buffer ? bytes.toString("hex") : String(bytes);
test("2n ** 63n + 5n is 8 bytes on the wire", hex.endsWith("8000000000000005"));
const back = attempt(() => decode(encode(order(big))).orders[0]?.lines[0]);
test("it comes back exact, as a bigint", back?.unitPriceMinor === big);
test("2n ** 64n is a RangeError",
  attempt(() => encode(order(2n ** 64n))) instanceof RangeError);

const run = spawnSync(process.execPath, ["--test", `${dir}/codec.test.mts`], {
  encoding: "utf8",
  timeout: 30_000,
});
const count = (name) =>
  Number(new RegExp(`^ℹ ${name} (\\d+)`, "m").exec(run.stdout)?.[1]);
console.log(`your tests: ${count("pass")} pass, ${count("fail")} fail`);
test("at least 3 tests pass and none fail",
  count("pass") >= 3 && count("fail") === 0);
if (ok.every(Boolean)) {
  console.log("PASS: price is a u64 bigint and the tests still pass");
} else {
  console.log("FAIL: write and read unitPriceMinor as a u64 bigint");
  process.exitCode = 1;
}
