// file: examples/4.2/exercises/ex-waves/check-waves.mjs
// Usage (repository root): node examples/4.2/exercises/ex-waves/check-waves.mjs
// Solution: SOLUTION=1, same command. Runs waves.mts with UV_THREADPOOL_SIZE=2, groups
// the finish times into waves and compares the wave sizes with prediction.txt.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-waves` : here;
const predicted = readFileSync(`${dir}/prediction.txt`, "utf8")
  .split("\n")
  .filter((line) => !line.startsWith("#"))
  .join(" ")
  .split(/\s+/)
  .filter(Boolean)
  .map(Number);

const env = { ...process.env, UV_THREADPOOL_SIZE: "2" };
delete env["NODE_OPTIONS"];
const run = spawnSync(process.execPath, [`${here}/waves.mts`], {
  encoding: "utf8",
  timeout: 20_000,
  env,
});
const times = [...run.stdout.matchAll(/^job \d+: (\d+) ms$/gm)]
  .map((m) => Number(m[1]))
  .sort((a, b) => a - b);
if (times.length !== 6) {
  console.log("FAIL: waves.mts did not print six finish times");
  process.exit(1);
}
const first = times[0] ?? 0;
const waves = [[times[0] ?? 0]];
for (const t of times.slice(1)) {
  const wave = waves[waves.length - 1] ?? [];
  if (t - (wave[wave.length - 1] ?? 0) > first / 2) waves.push([t]);
  else wave.push(t);
}
const actual = waves.map((w) => w.length);
console.log("predicted waves:", predicted.length > 0 ? predicted.join(" ") : "(nothing)");
console.log("actual waves:   ", actual.join(" "));
if (predicted.join(",") === actual.join(",")) {
  console.log("PASS: prediction matches");
} else {
  console.log("FAIL: write the wave sizes (one number per wave) in prediction.txt");
  process.exitCode = 1;
}
