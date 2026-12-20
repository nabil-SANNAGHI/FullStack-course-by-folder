// file: examples/4.2/exercises/ex-timeout/check-timeout.mjs
// Usage (repository root): node examples/4.2/exercises/ex-timeout/check-timeout.mjs
// Solution: SOLUTION=1, same command. Runs timeout-demo.mts (one worker, a 3 s spin
// with a 50 ms timeout, then a quick job). Passes when the first job rejects within
// 1 s and the second succeeds.
import { spawnSync } from "node:child_process";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-timeout` : here;
const run = spawnSync(process.execPath, [`${dir}/timeout-demo.mts`], {
  encoding: "utf8",
  timeout: 20_000,
});
process.stdout.write(run.stdout);
const first = /^first: (rejected|resolved) after (\d+) ms/m.exec(run.stdout);
const second = /^second: ok after/m.test(run.stdout);
const rejected = first !== null && first[1] === "rejected" && Number(first[2]) < 1000;
console.log(`first job rejected within 1 s: ${rejected}; second job ok: ${second}`);
if (rejected && second) {
  console.log("PASS: timeout rejects, worker replaced");
} else {
  console.log("FAIL: want a rejection within 1 s, then a successful second job");
  process.exitCode = 1;
}
