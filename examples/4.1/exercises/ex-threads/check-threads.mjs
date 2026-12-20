// file: examples/4.1/exercises/ex-threads/check-threads.mjs
// Usage (repository root): node examples/4.1/exercises/ex-threads/check-threads.mjs
// Solution: SOLUTION=1, same command. Linux only.
import { spawnSync } from "node:child_process";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-threads` : here;
const run = spawnSync(process.execPath, [`${dir}/threads.mts`], {
  encoding: "utf8",
  timeout: 10_000,
  env: { ...process.env, UV_THREADPOOL_SIZE: "1" },
});
process.stdout.write(run.stdout);
const read = (label) => {
  const m = new RegExp(`${label}: (\\d+) threads, (\\d+) libuv-worker`).exec(run.stdout);
  return m === null ? null : { threads: Number(m[1]), workers: Number(m[2]) };
};
const before = read("before");
const after = read("after");
if (before === null || after === null) {
  console.log("FAIL: need a 'before:' line and an 'after:' line");
  process.exitCode = 1;
} else if (before.workers === 0 && after.workers === 1 && after.threads === before.threads + 1) {
  console.log("PASS: one worker appeared (pool size 1)");
} else {
  console.log("FAIL: wanted 0 workers before, 1 after, and one thread more");
  process.exitCode = 1;
}
