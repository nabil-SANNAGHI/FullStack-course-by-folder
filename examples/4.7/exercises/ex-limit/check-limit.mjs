// file: examples/4.7/exercises/ex-limit/check-limit.mjs
// Usage (repository root): node examples/4.7/exercises/ex-limit/check-limit.mjs
// Solution: SOLUTION=1, same command (checks examples/4.7/solutions/ex-limit).
import { once } from "node:events";
import http from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-limit` : here;
const { createLimiter } = await import(pathToFileURL(`${dir}/limit.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};
const within = (promise, ms) =>
  Promise.race([promise, sleep(ms, "timeout", { ref: false })]);

let inFlight = 0;
let maxInFlight = 0;
const server = http.createServer((req, res) => {
  inFlight++;
  maxInFlight = Math.max(maxInFlight, inFlight);
  setTimeout(() => {
    inFlight--;
    res.end("ok");
  }, 40);
});
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const base = `http://127.0.0.1:${server.address().port}`;
const get = () =>
  fetch(base, { signal: AbortSignal.timeout(5000) }).then((r) => r.text());

try {
  // 1. ten calls, limit 3: all finish, the server never sees more than 3 at once
  const limiter = createLimiter(3);
  const calls = Array.from({ length: 10 }, () => limiter.run(get));
  const all = await within(Promise.all(calls), 5000);
  test("ten calls all finish", Array.isArray(all) && all.length === 10);
  test(`the server saw at most 3 at once (${maxInFlight})`, maxInFlight === 3);

  // 2. failures give their place back (limit 2, the first two tasks reject)
  const two = createLimiter(2);
  const results = Promise.allSettled([
    two.run(() => Promise.reject(new Error("a"))),
    two.run(() => Promise.reject(new Error("b"))),
    two.run(async () => "c"),
    two.run(async () => "d"),
  ]);
  const settled = await within(results, 2000);
  const verdicts = Array.isArray(settled) ? settled.map((s) => s.status).join() : "";
  test(
    "a rejected task gives its place back",
    verdicts === "rejected,rejected,fulfilled,fulfilled",
  );

  // 3. a queued call that aborts leaves the queue and never starts
  const one = createLimiter(1);
  const gate = Promise.withResolvers();
  const holder = one.run(() => gate.promise);
  let started = false;
  const ac = new AbortController();
  const waiting = one.run(async () => { started = true; }, ac.signal)
    .then(() => "resolved", (error) => error);
  await sleep(20);
  const reason = new Error("not interested");
  ac.abort(reason);
  const outcome = await within(waiting, 1000);
  test("an aborted queued call rejects with the reason", outcome === reason);
  gate.resolve("held done");
  await within(holder, 1000);
  await sleep(20);
  test("... and its task never started", started === false);
  const early = await one.run(async () => 1, AbortSignal.abort()).then(
    () => false,
    () => true,
  );
  test("an already aborted signal rejects at once", early);
  const again = await within(one.run(async () => "again"), 1000);
  test("the limiter still works afterwards", again === "again");
} finally {
  server.closeAllConnections();
  server.close();
}
if (ok) console.log("PASS: a limit, a queue, places returned, queued aborts honoured");
else {
  console.log("FAIL: release in finally; let a queued call remove itself on abort");
  process.exitCode = 1;
}
