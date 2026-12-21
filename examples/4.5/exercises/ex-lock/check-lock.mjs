// file: examples/4.5/exercises/ex-lock/check-lock.mjs
// Usage (repository root): node examples/4.5/exercises/ex-lock/check-lock.mjs
// Solution: SOLUTION=1, same command (checks examples/4.5/solutions/ex-lock).
// Starts one child process (hold-lock.mjs) and kills it by pid; no port.
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { once } from "node:events";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-lock` : here;
const lockModule = `${dir}/lock.mts`;
const { openLockedStore } = await import(pathToFileURL(lockModule).href);
setTimeout(() => {
  console.log("FAIL: timed out after 40 s");
  process.exit(1);
}, 40_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
async function attempt(storeDir) {
  try {
    const store = await openLockedStore(storeDir);
    await store.close();
    return { opened: true };
  } catch (error) {
    return { opened: false, code: error.code, message: String(error.message) };
  }
}
const work = await mkdtemp(path.join(os.tmpdir(), "ex-lock-"));
// the temporary folder and the pid differ every run: print placeholders
const mask = (text) =>
  text.replaceAll(work, "<tmp>").replaceAll(String(child.pid), "<pid>");
const say = (label, { message, ...rest }) => {
  console.log(`${label}: ${JSON.stringify(rest)}`);
  if (message !== undefined) console.log(`  said: ${mask(message)}`);
};
const store = path.join(work, "store");
const child = spawn(
  process.execPath,
  [`${here}/hold-lock.mjs`, lockModule, store],
  { stdio: ["pipe", "pipe", "inherit"] },
);
const exited = once(child, "exit");
try {
  const ready = await Promise.race([
    once(child.stdout, "data"),
    exited.then(() => null),
    new Promise((resolve) => setTimeout(resolve, 10_000, null).unref()),
  ]);
  test("the holder process opened the store", ready !== null);
  const second = await attempt(store);
  say("second open", second);
  test("a second process is refused with EEXIST", second.code === "EEXIST");
  test("the message names the holder's pid",
    second.message?.includes(`pid ${child.pid}`) === true);
  test("and says in use, not stale", /in use/.test(second.message ?? ""));

  child.kill("SIGKILL"); // no chance to remove its lock
  await exited;
  const third = await attempt(store);
  say("after SIGKILL", third);
  test("a lock from a dead pid is reported as stale",
    third.code === "EEXIST" && /stale/.test(third.message ?? ""));
  const kept = await readFile(path.join(store, "store.lock"), "utf8").catch(() => "");
  test("and not stolen: the lock file still names the dead pid",
    kept.trim() === String(child.pid));

  await rm(path.join(store, "store.lock"), { force: true }); // the operator's fix
  const fourth = await attempt(store);
  test("after the operator removes it, open works", fourth.opened === true);
  const fifth = await attempt(store);
  test("and close released the lock, so it opens again", fifth.opened === true);
} finally {
  if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
  await rm(work, { recursive: true, force: true });
}
if (ok) console.log("PASS: one process at a time; a stale lock is reported");
else {
  console.log("FAIL: create store.lock with 'wx', name the pid, release it in close()");
  process.exitCode = 1;
}
