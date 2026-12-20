// file: examples/4.1/exercises/ex-elu/check-elu.mjs
// Usage (repository root): node examples/4.1/exercises/ex-elu/check-elu.mjs
// Solution: SOLUTION=1, same command. Runs elu.mts and ranking.txt from one folder.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-elu` : here;
const run = spawnSync(process.execPath, [`${dir}/elu.mts`], {
  encoding: "utf8",
  timeout: 20_000,
});
process.stdout.write(run.stdout);
const measured = new Map(
  [...run.stdout.matchAll(/^(\w+): ([\d.]+)$/gm)].map((m) => [m[1], Number(m[2])]),
);
const measuredOrder = [...measured].sort((a, b) => a[1] - b[1]).map(([name]) => name);
const ranking = readFileSync(`${dir}/ranking.txt`, "utf8")
  .split("\n").map((l) => l.trim()).filter(Boolean);
if (measured.size !== 3) {
  console.log("FAIL: the three workloads must each print a utilization");
  process.exitCode = 1;
} else if (ranking.join(",") !== measuredOrder.join(",")) {
  console.log(`FAIL: ranking.txt must read ${measuredOrder.join(" < ")}`);
  process.exitCode = 1;
} else {
  console.log(`PASS: ${measuredOrder.join(" < ")}`);
}
