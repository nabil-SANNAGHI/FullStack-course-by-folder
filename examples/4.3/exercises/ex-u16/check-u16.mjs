// file: examples/4.3/exercises/ex-u16/check-u16.mjs
// Usage (repository root): node examples/4.3/exercises/ex-u16/check-u16.mjs
// Solution: SOLUTION=1, same command (checks examples/4.3/solutions/ex-u16/u16.mts).
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-u16` : here;
const file = `${dir}/u16.mts`;
const { writeU16, readU16 } = await import(pathToFileURL(file).href);

const ok = [];
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok.push(pass);
};
const hex = (value, order) => writeU16(value, order).toString("hex");
test("0x0102 BE is 0102", hex(0x0102, "BE") === "0102");
test("0x0102 LE is 0201", hex(0x0102, "LE") === "0201");
test("0xabcd LE is cdab", hex(0xabcd, "LE") === "cdab");
test("read BE 0102 is 258", readU16(Buffer.from("0102", "hex"), "BE") === 258);
test("read LE 0102 is 513", readU16(Buffer.from("0102", "hex"), "LE") === 513);
let refused = false;
try {
  writeU16(65536, "BE");
} catch (error) {
  refused = error instanceof RangeError;
}
test("65536 is refused with a RangeError", refused);

const run = spawnSync(process.execPath, [file], { encoding: "utf8", timeout: 10_000 });
console.log(run.stdout.trimEnd().split("\n").map((l) => `  | ${l}`).join("\n"));
if (ok.every(Boolean)) {
  console.log("PASS: u16 written and read in both orders");
} else {
  console.log("FAIL: fix writeU16 and readU16");
  process.exitCode = 1;
}
