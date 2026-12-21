// file: examples/4.2/exercises/ex-clone/check-clone.mjs
// Usage (repository root): node examples/4.2/exercises/ex-clone/check-clone.mjs
// Solution: SOLUTION=1, same command. Compares prediction.txt with a real run.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-clone` : here;
const lines = (text) =>
  text.split("\n").map((l) => l.trim()).filter((l) => l !== "" && !l.startsWith("#"));

const predicted = lines(readFileSync(`${dir}/prediction.txt`, "utf8"));
const run = spawnSync(process.execPath, [`${here}/clone.mts`], {
  encoding: "utf8",
  timeout: 10_000,
});
const actual = lines(run.stdout);
console.log("predicted:", predicted.join(" | ") || "(nothing written)");
console.log("actual:   ", actual.join(" | "));
if (predicted.join("\n") === actual.join("\n")) {
  console.log("PASS: prediction matches");
} else {
  console.log("FAIL: write five lines in the program's own format in prediction.txt");
  process.exitCode = 1;
}
