// file: examples/4.8/exercises/ex-sample/check-sample.mjs
// Usage (repository root): node examples/4.8/exercises/ex-sample/check-sample.mjs
// Solution: SOLUTION=1, same command (checks examples/4.8/solutions/ex-sample).
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-sample` : here;
const { sampledLogger } = await import(pathToFileURL(`${dir}/sample.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};

function recorder() {
  const lines = [];
  const at = (level) => (msg, fields) => lines.push({ level, msg, fields });
  return { lines, logger: { debug: at("debug"), info: at("info"), warn: at("warn"),
    error: at("error") } };
}
const summary = (lines) =>
  lines.map((l) => `${l.level}:${l.msg}:${l.fields?.["dropped"] ?? "-"}`).join(" ");

const r = recorder();
const log = sampledLogger(r.logger, 3);
log.info("a");
log.debug("b");
log.info("c");
log.info("d");
log.warn("w");
log.debug("e");
log.error("x");
test("every third debug or info line is kept, from the first, with the drop count",
  summary(r.lines) === "info:a:- info:d:2 warn:w:- error:x:1");

const w = recorder();
const noisy = sampledLogger(w.logger, 1000);
for (let i = 0; i < 10; i++) {
  noisy.warn(`w${i}`);
  noisy.error(`e${i}`);
}
test("warn and error are never sampled", w.lines.length === 20);

const s = recorder();
const quiet = sampledLogger(s.logger, 1000);
quiet.info("kept");
for (let i = 0; i < 5; i++) quiet.info("dropped");
quiet.warn("first warn");
quiet.warn("second warn");
test("a warn carries the count once, then the count starts again",
  summary(s.lines) === "info:kept:- warn:first warn:5 warn:second warn:-");

const t = recorder();
const ten = sampledLogger(t.logger, 10);
for (let i = 0; i < 100; i++) ten.info(`m${i}`);
test("100 lines at one in 10: 10 written, each after the first says 9",
  t.lines.length === 10
    && t.lines.slice(1).every((l) => l.fields?.["dropped"] === 9)
    && t.lines[0]?.fields?.["dropped"] === undefined);

const u = recorder();
const all = sampledLogger(u.logger, 1);
all.debug("a");
all.info("b");
test("everyN of 1 keeps every line, with no dropped field",
  u.lines.length === 2 && u.lines.every((l) => !("dropped" in (l.fields ?? {})))
    && u.lines[0]?.level === "debug" && u.lines[1]?.level === "info");

const v = recorder();
const given = Object.freeze({ orderId: 7 });
const kept = sampledLogger(v.logger, 2);
kept.info("one", given);
kept.info("two", given);
kept.info("three", given);
test("the caller's fields are kept and not changed",
  v.lines[1]?.fields?.["orderId"] === 7 && v.lines[1]?.fields?.["dropped"] === 1
    && !("dropped" in given));

const bad = [0, -1, 1.5, Number.NaN, Infinity].map((n) => {
  try {
    sampledLogger(recorder().logger, n);
    return false;
  } catch (error) {
    return error instanceof RangeError;
  }
});
test("an everyN that is not an integer of at least 1 throws RangeError",
  bad.every(Boolean));

if (ok) console.log("PASS: debug and info sampled, warn and error kept, drops counted");
else {
  console.log("FAIL: share one counter; never sample warn or error; carry the count");
  process.exitCode = 1;
}
