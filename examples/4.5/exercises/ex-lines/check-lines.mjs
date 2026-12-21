// file: examples/4.5/exercises/ex-lines/check-lines.mjs
// Usage (repository root): node examples/4.5/exercises/ex-lines/check-lines.mjs
// Solution: SOLUTION=1, same command (checks examples/4.5/solutions/ex-lines).
// Linux only: it counts the entries of /proc/self/fd.
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { readdirSync as listSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-lines` : here;
const { firstLines } = await import(pathToFileURL(`${dir}/lines.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
try {
  listSync("/proc/self/fd");
} catch {
  console.log("SKIP: no /proc/self/fd on this platform (Linux only)");
  process.exit(0);
}
const fds = () => listSync("/proc/self/fd").length;
const work = await mkdtemp(path.join(os.tmpdir(), "ex-lines-"));
try {
  const big = path.join(work, "big.txt");
  const small = path.join(work, "small.txt");
  await writeFile(big, Array.from({ length: 50_000 }, (_, i) => `row ${i}\n`).join(""));
  await writeFile(small, "one\r\ntwo\n");
  await sleep(50);
  const before = fds();
  const three = await firstLines(big, 3);
  await sleep(100);
  const delta = fds() - before;
  console.log(`first three ${JSON.stringify(three)}; descriptors opened: ${delta}`);
  test("the first three lines", three.join("|") === "row 0|row 1|row 2");
  test("no descriptor left open", delta === 0);
  const all = await firstLines(small, 10);
  test("a short file returns what it has, CRLF removed", all.join("|") === "one|two");
} finally {
  await rm(work, { recursive: true, force: true });
}
if (ok) console.log("PASS: stopped early and closed the file");
else {
  console.log("FAIL: close the readline interface and destroy its input");
  process.exitCode = 1;
}
