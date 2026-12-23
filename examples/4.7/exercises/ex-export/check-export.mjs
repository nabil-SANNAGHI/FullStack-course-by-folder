// file: examples/4.7/exercises/ex-export/check-export.mjs
// Usage (repository root): node examples/4.7/exercises/ex-export/check-export.mjs
// Solution: SOLUTION=1, same command (checks examples/4.7/solutions/ex-export).
import { once } from "node:events";
import http from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-export` : here;
const { streamExport } = await import(pathToFileURL(`${dir}/export.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};

const TOTAL = 100;
const states = new Map(); // route -> { produced, closed, result }
function makeSource(state) {
  return (async function* () {
    try {
      for (let i = 0; i < TOTAL; i++) {
        await sleep(5);
        state.produced++;
        yield Buffer.alloc(1024, 97);
      }
    } finally {
      state.closed = true;
    }
  })();
}

const server = http.createServer((req, res) => {
  const route = req.url ?? "/";
  const settled = Promise.withResolvers();
  const state = { produced: 0, closed: false, result: "pending", settled };
  states.set(route, state);
  const signal = route === "/signal" ? AbortSignal.timeout(60) : req.signal;
  streamExport(res, makeSource(state), signal).then(
    (result) => { state.result = result; },
    (error) => { state.result = `rejected ${error.code ?? error.name}`; },
  ).finally(() => state.settled.resolve());
});
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const base = `http://127.0.0.1:${server.address().port}`;
const settle = (route) =>
  Promise.race([states.get(route).settled.promise, sleep(2500, 0, { ref: false })]);

try {
  const full = await fetch(`${base}/full`, { signal: AbortSignal.timeout(5000) });
  const bytes = (await full.arrayBuffer()).byteLength;
  await settle("/full");
  const f = states.get("/full");
  const whole = bytes === TOTAL * 1024;
  test("a client that stays gets everything and 'done'", whole && f.result === "done");
  test("... and the source is closed", f.closed);

  const ac = new AbortController();
  const leaving = await fetch(`${base}/leave`, { signal: ac.signal });
  await leaving.body.getReader().read();
  ac.abort();
  await settle("/leave");
  const l = states.get("/leave");
  test("a client that leaves gives 'left'", l.result === "left");
  test("... the source is closed", l.closed);
  test("... and stopped producing", l.produced < TOTAL / 2);

  await fetch(`${base}/signal`, { signal: AbortSignal.timeout(5000) })
    .then((r) => r.arrayBuffer())
    .catch(() => 0);
  await settle("/signal");
  const s = states.get("/signal");
  test("an aborted signal gives 'left'", s.result === "left");
  test("... the source is closed and stopped early", s.closed && s.produced < TOTAL / 2);
} finally {
  server.closeAllConnections();
  server.close();
}
if (ok) console.log("PASS: a stream that ends cleanly when the client leaves");
else {
  console.log("FAIL: use pipeline with Readable.from(source) and the signal");
  process.exitCode = 1;
}
