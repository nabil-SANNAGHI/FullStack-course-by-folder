// file: examples/4.5/exercises/ex-watch/check-watch.mjs
// Usage (repository root): node examples/4.5/exercises/ex-watch/check-watch.mjs
// Solution: SOLUTION=1, same command (checks examples/4.5/solutions/ex-watch).
// Asserts the set of imported refs, not how many events fired. No port.
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-watch` : here;
const { watchImports } = await import(pathToFileURL(`${dir}/watch.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

const row = (ref) =>
  JSON.stringify({ ref, tenantId: "t1", currency: "EUR",
    lines: [{ sku: "PEN", quantity: 1, unitPrice: "1.20" }] });
async function drop(folder, name, refs) { // atomic: temp file, then rename
  const temp = path.join(folder, `.${name}.tmp`);
  await writeFile(temp, refs.map((r) => `${row(r)}\n`).join(""));
  await rename(temp, path.join(folder, name));
}
async function storedRefs(storeDir) {
  try {
    const text = await readFile(path.join(storeDir, "orders.ndjson"), "utf8");
    return [...new Set(text.split("\n").filter(Boolean).map((l) => JSON.parse(l).ref))]
      .sort();
  } catch {
    return [];
  }
}

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const work = await mkdtemp(path.join(os.tmpdir(), "ex-watch-"));
const inbox = path.join(work, "inbox");
const storeDir = path.join(work, "store");
await mkdir(inbox);
await writeFile(path.join(inbox, "old.ndjson"), `${row("OLD")}\n`); // before the watch
const controller = new AbortController();
try {
  const running = watchImports(inbox, storeDir, controller.signal).catch((e) => e);
  await sleep(200); // let the watcher attach: a sample, not a guarantee
  await drop(inbox, "a.ndjson", ["A1", "A2"]);
  await sleep(100);
  await writeFile(path.join(inbox, "notes.txt"), "not orders\n");
  await drop(inbox, "b.ndjson", ["B1"]);
  await sleep(100);
  await drop(inbox, "c.ndjson", ["C1"]);
  const want = ["A1", "A2", "B1", "C1"];
  let got = [];
  for (let i = 0; i < 50 && got.join() !== want.join(); i++) {
    await sleep(100);
    got = await storedRefs(storeDir);
  }
  console.log(`imported refs: ${JSON.stringify(got)}`);
  const same = got.join() === want.join();
  test("every new file's refs are in the store, nothing else", same);
  controller.abort();
  const result = await Promise.race([running, sleep(3_000, "hung")]);
  test("abort ends the watch within 3 s", result !== "hung");
  test("and it returns the names, not an error",
    Array.isArray(result) && result.join() === "a.ndjson,b.ndjson,c.ndjson");
} finally {
  controller.abort();
  await sleep(100);
  await rm(work, { recursive: true, force: true });
}
if (ok) console.log("PASS: new files imported, others ignored, abort ends the watch");
else {
  console.log("FAIL: watch the folder, filter by name, import each, end on abort");
  process.exitCode = 1;
}
