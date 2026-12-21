// file: examples/4.2/exercises/ex-canary/check-canary.mjs
// Usage (repository root): node examples/4.2/exercises/ex-canary/check-canary.mjs
// Solution: SOLUTION=1, same command. (1) poolLatencyMs returns a finite number >= 0
// for a 6-byte file; (2) your tests pass on your isSaturated; (3) they fail on each of
// five broken versions (mutants). No timing is asserted anywhere.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-canary` : here;
const scratch = mkdtempSync(`${tmpdir()}/ex-canary-`);

function testsPass(source) {
  writeFileSync(`${scratch}/saturated.mts`, source);
  copyFileSync(`${dir}/saturated.test.mts`, `${scratch}/saturated.test.mts`);
  const run = spawnSync(process.execPath, ["--test", `${scratch}/saturated.test.mts`], {
    encoding: "utf8",
    timeout: 30_000,
  });
  return run.status === 0;
}

const head =
  "export function isSaturated(samples: number[], limitMs: number): boolean {\n";
const slow = "samples.filter((s) => s > limitMs).length";
const mutants = {
  "always false": "return false;",
  "max instead of majority":
    "return samples.length > 0 && Math.max(...samples) > limitMs;",
  "equal counts as above":
    "return samples.filter((s) => s >= limitMs).length * 2 > samples.length;",
  "half counts as saturated":
    `return samples.length > 0 && ${slow} * 2 >= samples.length;`,
  "empty is saturated":
    `if (samples.length === 0) return true;\n  return ${slow} * 2 > samples.length;`,
};
try {
  const file = `${scratch}/six.txt`;
  writeFileSync(file, "6 byte");
  let latencyOk = false;
  try {
    const { poolLatencyMs } = await import(`${dir}/latency.mts`);
    const ms = await poolLatencyMs(file);
    latencyOk = typeof ms === "number" && Number.isFinite(ms) && ms >= 0;
  } catch {
    latencyOk = false;
  }
  console.log(`poolLatencyMs returns a finite number >= 0: ${latencyOk}`);
  const ok = testsPass(readFileSync(`${dir}/saturated.mts`, "utf8"));
  console.log(`your tests against your isSaturated: ${ok ? "pass" : "fail"}`);
  let caught = 0;
  for (const [name, code] of Object.entries(mutants)) {
    const broken = !testsPass(`${head}  ${code}\n}\n`);
    console.log(`mutant "${name}": ${broken ? "caught" : "SURVIVED"}`);
    if (broken) caught += 1;
  }
  if (latencyOk && ok && caught === 5) {
    console.log("PASS: latency works, tests pass, all five mutants caught");
  } else {
    console.log("FAIL: need poolLatencyMs, passing tests and all five mutants caught");
    process.exitCode = 1;
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
