// file: examples/4.9/exercises/ex-kill/check-kill.mjs
// Usage (repository root): node examples/4.9/exercises/ex-kill/check-kill.mjs
// Solution: SOLUTION=1, same command (checks examples/4.9/solutions/ex-kill).
// Linux only: reads /proc/<pid>/stat. A process that has ended may stay as a zombie
// (state Z) until its parent reaps it, so "ended" is: no entry, or state Z or X.
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-kill` : here;
const { killTree } = await import(pathToFileURL(`${dir}/kill-tree.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const state = async (pid) => {
  try {
    const text = await readFile(`/proc/${pid}/stat`, "utf8");
    return text.slice(text.lastIndexOf(")") + 2, text.lastIndexOf(")") + 3);
  } catch {
    return "gone";
  }
};
const ended = async (pid) => ["gone", "Z", "X"].includes(await state(pid));
async function waitEnded(pid, ms) {
  for (let t = 0; t < ms; t += 50) {
    if (await ended(pid)) return true;
    await sleep(50);
  }
  return false;
}

if (process.platform !== "linux") {
  console.log("FAIL: this check reads /proc and needs Linux");
  process.exit(1);
}
// The shell starts `sleep 61` in the background, prints its pid, then waits on a
// second sleep. `; true` keeps the shell from replacing itself with that sleep.
const shell = spawn("sh", ["-c", "sleep 61 & echo $!; sleep 62; true"], {
  detached: true,
  stdio: ["ignore", "pipe", "ignore"],
});
let leaf = 0;
// Nothing may outlive the check, whatever the starter did, also when the 30 s timer
// ends the process (an exit handler runs then; a finally block does not).
function cleanup() {
  for (const pid of [leaf, shell.pid, -shell.pid]) {
    if (!pid) continue;
    try {
      process.kill(pid, "SIGKILL");
    } catch {
      // already gone
    }
  }
}
process.on("exit", cleanup);
try {
  const text = await new Promise((resolve, reject) => {
    shell.stdout.once("data", resolve);
    shell.once("error", reject);
  });
  leaf = Number(String(text).trim());
  test("before: the shell and its descendant run",
    (await state(shell.pid)) !== "gone" && (await state(leaf)) !== "gone" &&
    !(await ended(leaf)));
  const done = killTree(shell);
  test("killTree returns a promise", done instanceof Promise);
  await done;
  test("the shell has exited", shell.exitCode !== null || shell.signalCode !== null);
  test("the descendant has ended too", await waitEnded(leaf, 3000));
  let threw = false;
  try {
    await killTree(shell);
  } catch {
    threw = true;
  }
  test("a second call on a finished child resolves without throwing", !threw);
} finally {
  cleanup();
}

if (ok) console.log("PASS: the shell and its descendant both ended");
else {
  console.log("FAIL: kill the process group (a negative pid), not only the child");
  process.exitCode = 1;
}
