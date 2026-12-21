// file: examples/4.2/exercises/ex-transfer/check-transfer.mjs
// Usage (repository root): node examples/4.2/exercises/ex-transfer/check-transfer.mjs
// Solution: SOLUTION=1, same command. Runs transfer.mts without NODE_OPTIONS and
// asserts a shape: byteLength 0 after the send and copy time at least 5 times send time.
import { spawnSync } from "node:child_process";

const here = import.meta.dirname;
const solution = process.env["SOLUTION"] === "1";
const dir = solution ? `${here}/../../solutions/ex-transfer` : here;
const env = { ...process.env };
delete env["NODE_OPTIONS"];
const run = spawnSync(process.execPath, [`${dir}/transfer.mts`], {
  encoding: "utf8",
  timeout: 30_000,
  env,
});
process.stdout.write(run.stdout);
const copy = /^copy: (\d+) ms, byteLength after: (\d+)$/m.exec(run.stdout);
const send = /^send: (\d+) ms, byteLength after: (\d+)$/m.exec(run.stdout);
if (copy === null || send === null) {
  console.log("FAIL: need a 'copy:' line and a 'send:' line");
  process.exitCode = 1;
} else {
  const ratio = Number(copy[1]) / Math.max(Number(send[1]), 1);
  const ok = Number(send[2]) === 0 && Number(copy[2]) === 64 * 1024 * 1024 && ratio >= 5;
  console.log(`byteLength after send: ${send[2]}; ratio >= 5: ${ratio >= 5}`);
  console.log(ok ? "PASS: moved, not copied" : "FAIL: want byteLength 0 and ratio >= 5");
  if (!ok) process.exitCode = 1;
}
