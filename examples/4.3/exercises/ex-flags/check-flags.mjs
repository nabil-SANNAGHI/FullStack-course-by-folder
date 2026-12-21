// file: examples/4.3/exercises/ex-flags/check-flags.mjs
// Usage (repository root): node examples/4.3/exercises/ex-flags/check-flags.mjs
// Solution: SOLUTION=1, same command (checks examples/4.3/solutions/ex-flags/).
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-flags` : here;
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
const empty = { id: "A-1", flags: 5, lines: [] };
const hex = attempt(() => encode(empty).toString("hex"));
test("flags byte sits after the version",
  hex === "0000000801050341" + "2d310000");
const back = attempt(() => decode(encode({ ...empty, flags: 0xff })).orders[0]);
test("flags 255 survive a round trip", back?.flags === 255);
test("flags 256 is a RangeError",
  attempt(() => encode({ ...empty, flags: 256 })) instanceof RangeError);

const run = spawnSync(process.execPath, ["--test", `${dir}/codec.test.mts`], {
  encoding: "utf8",
  timeout: 30_000,
});
const count = (name) =>
  Number(new RegExp(`^ℹ ${name} (\\d+)`, "m").exec(run.stdout)?.[1]);
console.log(`your tests: ${count("pass")} pass, ${count("fail")} fail`);
test("at least 5 tests pass and none fail", count("pass") >= 5 && count("fail") === 0);
if (ok.every(Boolean)) {
  console.log("PASS: flags field added and tested");
} else {
  console.log("FAIL: add the u8 flags field and extend the tests");
  process.exitCode = 1;
}
