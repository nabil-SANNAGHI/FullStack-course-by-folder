// file: examples/4.1/exercises/ex-tiers/check-tiers.mjs
// Usage (repository root): node examples/4.1/exercises/ex-tiers/check-tiers.mjs
// Solution: SOLUTION=1, same command. Counts V8 bailout lines that name lineTotal.
import { spawnSync } from "node:child_process";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-tiers` : here;
const run = spawnSync(process.execPath, ["--trace-deopt", `${dir}/tiers.mts`], {
  encoding: "utf8",
  timeout: 20_000,
});
const out = run.stdout.split("\n");
const bailouts = out.filter((l) => /bailout.*JSFunction lineTotal/.test(l));
const reasons = new Set(bailouts.map((l) => /reason: ([^)]+)\)/.exec(l)?.[1] ?? "?"));
const sum = out.find((l) => l.startsWith("sum:"));
console.log(`${sum}; bailouts for lineTotal: ${bailouts.length}`,
  bailouts.length > 0 ? `(reason: ${[...reasons].join(", ")})` : "");
if (sum !== "sum: 3009000") {
  console.log("FAIL: the printed sum must stay sum: 3009000");
  process.exitCode = 1;
} else if (bailouts.length > 0) {
  console.log("FAIL: lineTotal still deoptimizes");
  process.exitCode = 1;
} else {
  console.log("PASS: no bailout for lineTotal");
}
