// file: examples/4.9/exercises/ex-exec/check-exec.mjs
// Usage (repository root): node examples/4.9/exercises/ex-exec/check-exec.mjs
// Solution: SOLUTION=1, same command (checks examples/4.9/solutions/ex-exec).
// Five tiny children (process.execPath, `-e`); no shell, no port.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-exec` : here;
const m = await import(pathToFileURL(`${dir}/exec-bounded.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const node = process.execPath;
const limits = { maxBytes: 1000, timeoutMs: 400 };
// The marker word lets run-all.sh look for children left alive.
const MARK = "ao49-ex";
const attempt = async (script, extra = []) => {
  try {
    return { value: await m.execBounded(node, ["-e", script, MARK, ...extra], limits) };
  } catch (error) {
    return { error };
  }
};
const isNamed = (r, name) => r.error?.name === name && r.error instanceof Error;
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

const done = await attempt('console.log("hi"); console.error("warn")');
test("a quick child gives its stdout and stderr",
  done.value?.stdout === "hi\n" && done.value?.stderr === "warn\n");
const bad = await attempt("process.exit(3)");
test("a non-zero exit is an ExitError with the code",
  isNamed(bad, "ExitError") && bad.error.code === 3);
const big = await attempt('process.stdout.write("x".repeat(5000))');
test("output past maxBytes is an OutputLimitError", isNamed(big, "OutputLimitError"));
const tmp = await mkdtemp(`${tmpdir()}/ao49-ex-`);
try {
  const script = 'require("fs").writeFileSync(process.argv[2],String(process.pid));' +
    "setTimeout(() => process.exit(0), 3000)"; // ends itself: no orphan
  const slow = await attempt(script, [`${tmp}/slow.pid`]);
  test("a child that does not finish is a TimeoutError", isNamed(slow, "TimeoutError"));
  const pid1 = Number(await readFile(`${tmp}/slow.pid`, "utf8"));
  await sleep(100);
  test("and it is gone afterwards", !alive(pid1));
  const stubborn = 'process.on("SIGTERM", () => {});' + script;
  const hard = await attempt(stubborn, [`${tmp}/hard.pid`]);
  test("a child that ignores SIGTERM is also a TimeoutError",
    isNamed(hard, "TimeoutError"));
  const pid2 = Number(await readFile(`${tmp}/hard.pid`, "utf8"));
  await sleep(100);
  test("and it is gone too", !alive(pid2));
} finally {
  await rm(tmp, { recursive: true, force: true });
}

if (ok) console.log("PASS: stdout, three named errors, no child left");
else {
  console.log("FAIL: timeout + killSignal + maxBuffer; map each failure to its error");
  process.exitCode = 1;
}
