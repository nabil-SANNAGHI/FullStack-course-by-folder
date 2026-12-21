// file: examples/4.5/exercises/ex-append/check-append.mjs
// Usage (repository root): node examples/4.5/exercises/ex-append/check-append.mjs
// Solution: SOLUTION=1, same command (checks examples/4.5/solutions/ex-append).
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-append` : here;
const { appendRecord } = await import(pathToFileURL(`${dir}/append.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const work = await mkdtemp(path.join(os.tmpdir(), "ex-append-"));
try {
  const file = path.join(work, "log.ndjson");
  await Promise.all(Array.from({ length: 1000 }, (_, n) => appendRecord(file, { n })));
  const lines = (await readFile(file, "utf8")).split("\n").slice(0, -1);
  console.log(`1000 concurrent calls: ${lines.length} lines`);
  test("1,000 lines", lines.length === 1000);
  const parsed = lines.map((line) => {
    try {
      return JSON.parse(line).n;
    } catch {
      return -1;
    }
  });
  test("every line is whole JSON", !parsed.includes(-1));
  test("in call order", parsed.every((n, i) => n === i));

  let code = "";
  await appendRecord(path.join(work, "none", "x.ndjson"), { n: 0 }).catch((error) => {
    code = error.code;
  });
  test("a failing call rejects (ENOENT)", code === "ENOENT");
  const again = path.join(work, "again.ndjson");
  await appendRecord(again, { n: 1 });
  test("a later call on another file still works",
    (await readFile(again, "utf8")) === '{"n":1}\n');
} finally {
  await rm(work, { recursive: true, force: true });
}
if (ok) console.log("PASS: whole lines, in call order");
else {
  console.log("FAIL: append, do not read and rewrite; chain the calls per file");
  process.exitCode = 1;
}
