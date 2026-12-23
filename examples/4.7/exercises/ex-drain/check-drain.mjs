// file: examples/4.7/exercises/ex-drain/check-drain.mjs
// Usage (repository root): node examples/4.7/exercises/ex-drain/check-drain.mjs
// Solution: SOLUTION=1, same command (checks examples/4.7/solutions/ex-drain).
import { once } from "node:events";
import http from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-drain` : here;
const { drainingServer } = await import(pathToFileURL(`${dir}/drain.mts`).href);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};

// One server with one idle keep-alive connection and one active response that ends
// after `holdMs` (never, when null).
async function scenario(holdMs) {
  const server = http.createServer((req, res) => {
    res.write("start");
    if (holdMs !== null) setTimeout(() => res.end(), holdMs);
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening", { signal: AbortSignal.timeout(5000) });
  const port = server.address().port;
  const agent = new http.Agent({ keepAlive: true });
  const idle = http.get({ port, host: "127.0.0.1", agent }, (res) => res.resume());
  idle.on("error", () => {});
  await sleep(50);
  const url = `http://127.0.0.1:${port}/`;
  const held = await fetch(url, { signal: AbortSignal.timeout(5000) });
  const body = held.text().then(() => "ended", () => "cut");
  const open = () =>
    new Promise((resolve) => server.getConnections((_e, n) => resolve(n)));
  const before = await open();
  const started = performance.now();
  const outcome = await Promise.race([
    drainingServer(server, holdMs === null ? 300 : 2000),
    sleep(3000, "hung", { ref: false }),
  ]);
  const ms = performance.now() - started;
  const after = await open();
  const how = await Promise.race([body, sleep(1000, "open", { ref: false })]);
  server.closeAllConnections(); // clean up whatever a wrong answer left
  server.close();
  agent.destroy();
  return { before, outcome, ms, after, how };
}

try {
  const a = await scenario(100);
  test(`two connections before (${a.before})`, a.before === 2);
  test("the response finishes in time: not forced", a.outcome?.forced === false);
  test("... without waiting for the deadline", a.ms < 1500);
  test("... and nothing is open", a.after === 0 && a.how === "ended");

  const b = await scenario(null);
  test("a response that never ends: the call returns", b.outcome !== "hung");
  test("... forced", b.outcome?.forced === true);
  test("... not before the deadline", b.ms >= 250);
  test("... the held connection was cut, none is open", b.after === 0 && b.how === "cut");
} finally {
  // every server was closed inside scenario()
}
if (ok) console.log("PASS: close, idle, deadline, then force: connections drained");
else {
  console.log("FAIL: race the 'close' event against a timer; then closeAllConnections()");
  process.exitCode = 1;
}
