// file: examples/4.1/exercises/ex-alert/check-alert.mjs
// Usage (repository root): node examples/4.1/exercises/ex-alert/check-alert.mjs
// Solution: SOLUTION=1, same command. Runs your tests against your isDegraded, then
// against five broken versions (mutants) of it; each must fail your tests.
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-alert` : here;
const source = readFileSync(`${dir}/alert.mts`, "utf8");
const scratch = mkdtempSync(`${tmpdir()}/ex-alert-`);

function testsPass(alertSource) {
  writeFileSync(`${scratch}/alert.mts`, alertSource);
  copyFileSync(`${dir}/alert.test.mts`, `${scratch}/alert.test.mts`);
  const run = spawnSync(process.execPath, ["--test", `${scratch}/alert.test.mts`], {
    encoding: "utf8",
    timeout: 30_000,
  });
  return run.status === 0;
}

const head = `export interface LoopReport {
  windowMs: number; utilization: number; samples: number;
  delayMeanMs: number; delayP99Ms: number; delayMaxMs: number;
}
export interface Limits { maxP99Ms: number; maxUtilization: number }
export function isDegraded(report: LoopReport, limits: Limits): boolean {
`;
const mutants = {
  "always false": "return false;",
  "always true": "return true;",
  "ignores utilization": "return report.delayP99Ms > limits.maxP99Ms;",
  "ignores p99": "return report.utilization > limits.maxUtilization;",
  "equal counts as above":
    "return report.delayP99Ms >= limits.maxP99Ms ||" +
    " report.utilization >= limits.maxUtilization;",
};
try {
  const ok = testsPass(source);
  console.log(`your tests against your isDegraded: ${ok ? "pass" : "fail"}`);
  let caught = 0;
  for (const [name, code] of Object.entries(mutants)) {
    const broken = !testsPass(`${head}  ${code}\n}\n`);
    console.log(`mutant "${name}": ${broken ? "caught" : "SURVIVED"}`);
    if (broken) caught += 1;
  }
  if (ok && caught === 5) {
    console.log("PASS: implementation passes, all five mutants caught");
  } else {
    console.log("FAIL: need passing tests that catch all five mutants");
    process.exitCode = 1;
  }
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
