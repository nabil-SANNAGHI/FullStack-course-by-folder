// file: examples/4.7/exercises/ex-fetch/check-fetch.mjs
// Usage (repository root): node examples/4.7/exercises/ex-fetch/check-fetch.mjs
// Solution: SOLUTION=1, same command (checks examples/4.7/solutions/ex-fetch).
import { once } from "node:events";
import http from "node:http";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-fetch` : here;
const url = pathToFileURL(`${dir}/fetch-json.mts`).href;
const { fetchJson, NetworkError } = await import(url);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};

const server = http.createServer((req, res) => {
  const route = req.url ?? "/";
  if (route === "/ok") res.end('{"ref":"PO-1"}');
  else if (route === "/five") res.writeHead(503).end("busy");
  else if (route === "/four") res.writeHead(404).end('{"error":"no such order"}');
  else if (route === "/reset") req.socket.destroy();
  // any other route never answers
});
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;
const fail = (u, options) => fetchJson(u, options).then(() => null, (error) => error);
const shape = (e, code, retryable) =>
  e instanceof NetworkError && e.code === code && e.retryable === retryable;

// A second server that counts connections: two sequential 404s with a large body are
// served over one connection only if the first body was read to its end. The pause
// lets the first connection go back to the pool (Section 4.7.8: `paused`).
let connections = 0;
const counting = http.createServer((req, res) => {
  res.writeHead(404).end("x".repeat(300_000));
});
counting.on("connection", () => connections++);
counting.listen(0, "127.0.0.1");
await once(counting, "listening", { signal: AbortSignal.timeout(5000) });
const countingBase = `http://127.0.0.1:${counting.address().port}`;

try {
  const body = await fetchJson(`${base}/ok`, { timeoutMs: 2000 });
  test("a 200 gives the parsed JSON", JSON.stringify(body) === '{"ref":"PO-1"}');
  const quick = { timeoutMs: 2000 };
  const five = await fail(`${base}/five`, quick);
  test("a 503 is HTTP, retryable", shape(five, "HTTP", true));
  const four = await fail(`${base}/four`, quick);
  test("a 404 is HTTP, not retryable", shape(four, "HTTP", false));
  const reset = await fail(`${base}/reset`, quick);
  test("a reset socket is RESET, retryable", shape(reset, "RESET", true));
  const late = await fail(`${base}/hold`, { timeoutMs: 150 });
  test("a deadline is TIMEOUT, retryable", shape(late, "TIMEOUT", true));

  const reason = new Error("caller left");
  const ac = new AbortController();
  setTimeout(() => ac.abort(reason), 50);
  const left = await fail(`${base}/hold`, { timeoutMs: 3000, signal: ac.signal });
  test("the caller's abort is rethrown as it was", left === reason);

  await fail(`${countingBase}/one`, { timeoutMs: 2000 });
  await sleep(50);
  await fail(`${countingBase}/two`, { timeoutMs: 2000 });
  test("an error reply's body is read, so one connection serves two", connections === 1);

  server.close();
  await once(server, "close", { signal: AbortSignal.timeout(5000) });
  const refused = await fail(`${base}/ok`, quick);
  test("a closed port is REFUSED, retryable", shape(refused, "REFUSED", true));
} finally {
  counting.closeAllConnections();
  counting.close();
  server.closeAllConnections();
  server.close();
}
if (ok) console.log("PASS: every failure is one NetworkError, a caller's abort is not");
else {
  console.log("FAIL: classify TimeoutError and cause.code; rethrow a caller abort");
  process.exitCode = 1;
}
