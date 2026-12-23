// file: examples/4.8/exercises/ex-bounded/check-bounded.mjs
// Usage (repository root): node examples/4.8/exercises/ex-bounded/check-bounded.mjs
// Solution: SOLUTION=1, same command (checks examples/4.8/solutions/ex-bounded).
import { setImmediate as turn } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-bounded` : here;
const { boundedSink } = await import(pathToFileURL(`${dir}/bounded.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
let unhandled = 0;
process.on("unhandledRejection", () => {
  unhandled += 1;
});
const settle = async () => {
  for (let i = 0; i < 3; i++) await turn();
};

// A line of exactly `size` bytes: its level, then a tag, padded with `pad` (one or two
// bytes a character).
function mk(level, tag, size, pad = "x") {
  const base = JSON.stringify({ level, msg: tag, pad: "" });
  const count = (size - base.length) / Buffer.byteLength(pad);
  return JSON.stringify({ level, msg: tag, pad: pad.repeat(count) });
}
const tags = (lines) => lines.map((l) => {
  const o = (() => {
    try {
      return JSON.parse(l);
    } catch {
      return { msg: l.slice(0, 3) };
    }
  })();
  return o.dropped === undefined ? o.msg : `dropped=${o.dropped}`;
}).join(" ");

// A sink that stalls every write until release(); afterwards writes settle at once,
// until hold() stalls it again.
function stalled() {
  const calls = [];
  const waiting = [];
  let stall = true;
  const sink = (line) => {
    calls.push(line);
    if (!stall) return Promise.resolve();
    return new Promise((resolve) => waiting.push(resolve));
  };
  const release = async () => {
    stall = false;
    for (const resolve of waiting.splice(0)) resolve();
    await settle();
  };
  const hold = () => {
    stall = true;
  };
  return { calls, sink, release, hold };
}

{
  const calls = [];
  const sink = boundedSink((line) => void calls.push(line), { maxBytes: 10 });
  const big = mk("info", "big", 200);
  sink(big);
  sink(mk("debug", "two", 50));
  sink(mk("error", "three", 50));
  await settle();
  test("an idle sink gets each line at once, whatever its size, in order",
    tags(calls) === "big two three" && calls[0] === big);
}
{
  const s = stalled();
  const sink = boundedSink(s.sink, { maxBytes: 120 });
  sink(mk("info", "i1", 40));
  sink(mk("info", "i2", 40));
  sink(mk("info", "i3", 40));
  sink(mk("info", "i4", 40));
  test("a stalled sink gets one line, the others wait", tags(s.calls) === "i1");
  sink(mk("info", "i5", 40));
  sink(mk("error", "e6", 40));
  await s.release();
  test("a full queue drops info, a new error pushes out the oldest, a summary follows",
    tags(s.calls) === "i1 i3 i4 e6 dropped=2");
  const last = JSON.parse(s.calls[4] ?? "{}");
  test("the summary is a warn line named \"log lines dropped\"",
    last.level === "warn" && last.msg === "log lines dropped" && last.dropped === 2);
  s.calls.length = 0;
  s.hold();
  sink(mk("info", "j1", 40));
  for (const tag of ["j2", "j3", "j4", "j5"]) sink(mk("info", tag, 40));
  await s.release();
  test("a second stall starts from an empty queue and a zero count",
    tags(s.calls) === "j1 j2 j3 j4 dropped=1");
}
{
  const s = stalled();
  const sink = boundedSink(s.sink, { maxBytes: 120 });
  sink(mk("info", "i1", 40));
  sink(mk("warn", "w2", 40));
  sink(mk("info", "i3", 40));
  sink(mk("warn", "w4", 40));
  sink(mk("error", "e5", 40));
  sink(mk("error", "e6", 40));
  await s.release();
  test("a warn or error pushes out only debug and info; when none is left it is dropped",
    tags(s.calls) === "i1 w2 w4 e5 dropped=2");
}
{
  const s = stalled();
  const sink = boundedSink(s.sink, { maxBytes: 120 });
  sink(mk("debug", "d1", 40));
  for (let i = 0; i < 10_000; i++) sink(mk("info", `m${i}`, 40));
  await s.release();
  const summary = JSON.parse(s.calls.at(-1) ?? "{}");
  test("10,000 lines against a stall: 1 + 3 delivered, 9,997 counted in one summary",
    s.calls.length === 5 && summary.dropped === 9997);
}
{
  const s = stalled();
  const sink = boundedSink(s.sink, { maxBytes: 120 });
  sink(mk("info", "i1", 40));
  sink("raw-1" + "x".repeat(35));
  sink("raw-2" + "x".repeat(35));
  sink("raw-3" + "x".repeat(35));
  sink(mk("warn", "w5", 40));
  await s.release();
  test("a line with no readable level counts as info",
    tags(s.calls) === "i1 raw raw w5 dropped=1");
}
{
  const s = stalled();
  const sink = boundedSink(s.sink, { maxBytes: 250 });
  sink(mk("info", "q0", 100));
  for (const tag of ["q1", "q2", "q3"]) sink(mk("info", tag, 100, "\u00e9"));
  await s.release();
  test("the limit counts bytes, not characters: two 100-byte lines fit in 250, not three",
    tags(s.calls) === "q0 q1 q2 dropped=1");
}
{
  const s = stalled();
  const sink = boundedSink(s.sink, { maxBytes: 80 });
  sink(mk("info", "i1", 40));
  sink(mk("info", "i2", 40));
  sink(mk("info", "i3", 40));
  sink(mk("info", "i4", 40));
  await s.release();
  test("a queue filled to exactly maxBytes holds; one byte more is a drop",
    tags(s.calls) === "i1 i2 i3 dropped=1");
}
{
  const calls = [];
  let first = true;
  const sink = boundedSink((line) => {
    calls.push(line);
    if (first) {
      first = false;
      return Promise.reject(new Error("disk gone"));
    }
    return Promise.resolve();
  }, { maxBytes: 1000 });
  sink(mk("info", "a", 40));
  sink(mk("info", "b", 40));
  sink(mk("info", "c", 40));
  await settle();
  test("a rejected write does not stop the queue and leaks no rejection",
    tags(calls) === "a b c" && unhandled === 0);
}
{
  const calls = [];
  let first = true;
  const sink = boundedSink((line) => {
    calls.push(line);
    if (first) {
      first = false;
      throw new Error("sync fault");
    }
  }, { maxBytes: 1000 });
  let threw = false;
  try {
    sink(mk("info", "a", 40));
    sink(mk("info", "b", 40));
  } catch {
    threw = true;
  }
  await settle();
  test("a sink that throws does not break the caller or the next line",
    !threw && tags(calls) === "a b");
}

if (ok) console.log("PASS: a limit, drops counted, errors kept, a summary, no deadlock");
else {
  console.log("FAIL: queue by bytes; drop low levels first; count; summary on empty");
  process.exitCode = 1;
}
