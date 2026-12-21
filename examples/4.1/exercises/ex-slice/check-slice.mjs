// file: examples/4.1/exercises/ex-slice/check-slice.mjs
// Usage (repository root): node examples/4.1/exercises/ex-slice/check-slice.mjs
// Solution: SOLUTION=1, same command.
import { spawnSync } from "node:child_process";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-slice` : here;
const run = spawnSync(process.execPath, [`${dir}/slice.mts`], {
  encoding: "utf8",
  timeout: 20_000,
});
process.stdout.write(run.stdout);
const m = /slice (\d+) ms: p99 delay ([\d.]+) ms/.exec(run.stdout);
if (m === null) {
  console.log("FAIL: no report line");
  process.exitCode = 1;
} else if (Number(m[2]) < 40) {
  console.log(`PASS: slice ${m[1]} ms keeps p99 under 40 ms`);
} else {
  console.log(`FAIL: p99 ${m[2]} ms is not under 40 ms`);
  process.exitCode = 1;
}
