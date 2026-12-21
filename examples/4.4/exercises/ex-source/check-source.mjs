// file: examples/4.4/exercises/ex-source/check-source.mjs
// Usage (repository root): node examples/4.4/exercises/ex-source/check-source.mjs
// Solution: SOLUTION=1, same command (checks examples/4.4/solutions/ex-source).
import { setImmediate as turn } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-source` : here;
const { Counter } = await import(pathToFileURL(`${dir}/source.mts`).href);

const ok = [];
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok.push(pass);
};

// A consumer that stalls: it asks for the first read, then never reads again.
const stalled = new Counter(1000, 4);
stalled.read(0);
for (let i = 0; i < 20; i++) await turn();
console.log(`stalled: produced ${stalled.produced} of 1000 (mark 4)`);
test("a stalled consumer leaves at most 5 produced", stalled.produced <= 5);

// A consumer that reads everything still gets every number in order.
const all = [];
for await (const n of new Counter(1000, 4)) all.push(n);
test("a draining consumer gets 1..1000", all.length === 1000 && all[999] === 1000);
test("in order", all.every((n, i) => n === i + 1));

if (ok.every(Boolean)) {
  console.log("PASS: read() stops at push() false and resumes");
} else {
  console.log("FAIL: make _read stop when push() returns false");
  process.exitCode = 1;
}
