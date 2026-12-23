// file: examples/4.6/exercises/ex-next/check-next.mjs
// Usage (repository root): node examples/4.6/exercises/ex-next/check-next.mjs
// Solution: SOLUTION=1, same command (checks examples/4.6/solutions/ex-next).
import { EventEmitter, getEventListeners } from "node:events";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-next` : here;
const { nextEvent } = await import(pathToFileURL(`${dir}/next.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const left = (e, signal) =>
  e.listenerCount("go") + e.listenerCount("error") +
  (signal ? getEventListeners(signal, "abort").length : 0);

// 1. resolve: the array of arguments, then nothing left behind
const a = new EventEmitter();
const ac1 = new AbortController();
const p1 = nextEvent(a, "go", { signal: ac1.signal });
a.emit("go", "x", 2);
const got = await p1;
test("resolves with the array of arguments", JSON.stringify(got) === '["x",2]');
const n1 = left(a, ac1.signal);
test(`no listener left after resolve (${n1})`, n1 === 0);

// 2. reject: an "error" event before the event
const b = new EventEmitter();
const ac2 = new AbortController();
const p2 = nextEvent(b, "go", { signal: ac2.signal });
b.emit("error", new Error("boom"));
const failure = await p2.then(() => null, (error) => error);
test("rejects with the emitted error", failure?.message === "boom");
test(`no listener left after reject (${left(b, ac2.signal)})`, left(b, ac2.signal) === 0);

// 3. abort
const c = new EventEmitter();
const ac3 = new AbortController();
const p3 = nextEvent(c, "go", { signal: ac3.signal });
ac3.abort();
const aborted = await p3.then(() => null, (error) => error);
test("an abort rejects with an AbortError", aborted?.name === "AbortError");
test(`no listener left after abort (${left(c, ac3.signal)})`, left(c, ac3.signal) === 0);

// 4. it works without a signal, and does not take a second event
const d = new EventEmitter();
const p4 = nextEvent(d, "go");
d.emit("go", 1);
d.emit("go", 2);
test("without a signal: the first event only", JSON.stringify(await p4) === "[1]");
test("and nothing left", left(d) === 0);

if (ok) console.log("PASS: one event, three exits, no listener left behind");
else {
  console.log("FAIL: remove every listener on every path (events.once does)");
  process.exitCode = 1;
}
