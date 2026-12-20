// file: examples/4.2/exercises/ex-counter/check-counter.mjs
// Usage (repository root): node examples/4.2/exercises/ex-counter/check-counter.mjs
// Solution: SOLUTION=1, same command. Runs counter.mts five times; every run must
// print a total equal to the expected one.
import { spawnSync } from "node:child_process";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-counter` : here;
let exact = 0;
for (let run = 1; run <= 5; run += 1) {
  const result = spawnSync(process.execPath, [`${dir}/counter.mts`], {
    encoding: "utf8",
    timeout: 30_000,
  });
  const m = /^total (\d+), expected (\d+)$/m.exec(result.stdout);
  const ok = m !== null && m[1] === m[2];
  const shown = m === null ? "no total printed" : m[0];
  console.log(`run ${run}: ${shown} ${ok ? "ok" : "LOST"}`);
  if (ok) exact += 1;
}
if (exact === 5) {
  console.log("PASS: five runs, no lost update");
} else {
  console.log(`FAIL: ${exact} of 5 runs were exact`);
  process.exitCode = 1;
}
