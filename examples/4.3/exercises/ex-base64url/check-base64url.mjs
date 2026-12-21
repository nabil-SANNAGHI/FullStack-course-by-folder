// file: examples/4.3/exercises/ex-base64url/check-base64url.mjs
// Usage (repository root): node examples/4.3/exercises/ex-base64url/check-base64url.mjs
// Solution: SOLUTION=1, same command. Compares prediction.txt with a real run and
// wants an explanation.txt of at least 15 words (you grade the words yourself).
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const here = import.meta.dirname;
const dir =
  process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-base64url` : here;
const lines = (text) =>
  text.split("\n").map((l) => l.trim()).filter((l) => l !== "" && !l.startsWith("#"));

const predicted = lines(readFileSync(`${dir}/prediction.txt`, "utf8"));
const run = spawnSync(process.execPath, [`${here}/decode.mts`], {
  encoding: "utf8",
  timeout: 10_000,
});
const actual = lines(run.stdout);
const words = lines(readFileSync(`${dir}/explanation.txt`, "utf8")).join(" ")
  .split(/\s+/).filter(Boolean).length;
console.log("predicted:", predicted.join(" | ") || "(nothing written)");
console.log("actual:   ", actual.join(" | "));
console.log("explanation words:", words);
if (predicted.join("\n") === actual.join("\n") && words >= 15) {
  console.log("PASS: prediction matches and an explanation is written");
} else {
  console.log("FAIL: predict both lines and explain in at least 15 words");
  process.exitCode = 1;
}
