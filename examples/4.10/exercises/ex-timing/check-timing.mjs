// file: examples/4.10/exercises/ex-timing/check-timing.mjs
// Usage (repository root): node examples/4.10/exercises/ex-timing/check-timing.mjs
// Solution: SOLUTION=1, same command (checks examples/4.10/solutions/ex-timing).
// Two servers on port 0: an "order" server (10 requests take 2 ms, 80 take 20, 9 take
// 80, one takes 200: p50 about 20, p99 about 80, max about 200; 10 warm-up requests
// come first, before the timing starts) and the
// diagnostics copy. Fake token, loopback only; both are closed before the end.
import { channel } from "node:diagnostics_channel";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { file, finish, load, test } from "../harness.mjs";

const { createDiagCopy, startTiming } = await load(import.meta.dirname, "diag-copy.mts");
const TOKEN = ["tok", "fake6", "timing", "abcdefghij"].join("_");
const listen = (server) => new Promise((resolve) =>
  server.listen(0, "127.0.0.1", () => resolve(server.address().port)));
const get = async (port, path, init = {}) => {
  const res = await fetch(`http://127.0.0.1:${port}${path}`, init);
  const body = await res.json().catch(() => null);
  return { status: res.status, headers: res.headers, body };
};
const auth = { headers: { authorization: `Bearer ${TOKEN}` } };

let arrived = 0;
const orders = createServer((_req, res) => {
  arrived++;
  const ms = arrived <= 10 ? 2 : arrived <= 90 ? 20 : arrived <= 99 ? 80 : 200;
  setTimeout(() => res.end("ok"), ms);
});
const orderPort = await listen(orders);
const order = async () => (await fetch(`http://127.0.0.1:${orderPort}/`)).text();
await Promise.all(Array.from({ length: 10 }, order)); // warm-up, not timed
arrived = 0;
const timing = startTiming();
const diag = createDiagCopy({ token: TOKEN, timing });
const diagPort = await listen(diag);
for (let batch = 0; batch < 10; batch++) {
  await Promise.all(Array.from({ length: 10 }, order));
}

const answer = await get(diagPort, "/debug/timing", auth);
const body = answer.body ?? {};
test("GET /debug/timing with the token answers 200", answer.status === 200);
test("it counts the 100 order requests and not its own", body.count === 100);
test("milliseconds: p50 between 15 and 60, p99 between 70 and 150, max over 190",
  body.p50Ms >= 15 && body.p50Ms < 60 && body.p99Ms >= 70 && body.p99Ms < 150 &&
  body.maxMs > 190 && body.maxMs < 1_000);
test("asking twice, or with a query string, does not change the count",
  (await get(diagPort, "/debug/timing", auth)).body?.count === 100 &&
  (await get(diagPort, "/debug/timing?x=1", auth)).body?.count === 100);
test("the scheme is case-insensitive: \"bearer\" works",
  (await get(diagPort, "/debug/timing",
    { headers: { authorization: `bearer ${TOKEN}` } })).status === 200);
test("another scheme, or the bare token, is 401",
  (await get(diagPort, "/debug/timing",
    { headers: { authorization: `Digest ${TOKEN}` } })).status === 401 &&
  (await get(diagPort, "/debug/timing",
    { headers: { authorization: TOKEN } })).status === 401);
test("a token in the query string is 401: only the header counts",
  (await get(diagPort, `/debug/timing?token=${TOKEN}`)).status === 401 &&
  (await get(diagPort, `/debug/timing?access_token=${TOKEN}`)).status === 401);
test("no token: 401 with www-authenticate",
  await get(diagPort, "/debug/timing").then((r) =>
    r.status === 401 && r.headers.get("www-authenticate") === "Bearer"));
test("a wrong token, same length: 401",
  (await get(diagPort, "/debug/timing",
    { headers: { authorization: `Bearer ${TOKEN.slice(0, -1)}X` } })).status === 401);
test("POST with the token: 405 and allow GET",
  await get(diagPort, "/debug/timing", { ...auth, method: "POST" })
    .then((r) => r.status === 405 && r.headers.get("allow") === "GET"));
test("an unknown route with the token is 404, without it 401",
  (await get(diagPort, "/debug/nothing", auth)).status === 404 &&
  (await get(diagPort, "/debug/nothing")).status === 401);
timing.stop();
await order();
test("after stop(), a request is not counted and no channel has a subscriber",
  (await get(diagPort, "/debug/timing", auth)).body?.count === 100 &&
  !channel("http.server.request.start").hasSubscribers &&
  !channel("http.server.response.finish").hasSubscribers);
// A stubbed clock: a request that takes 0 ns is still recorded, as 1 ns.
const second = startTiming();
const fake = { url: "/x" };
performance.now = () => 5;
channel("http.server.request.start").publish({ request: fake });
channel("http.server.response.finish").publish({ request: fake });
delete performance.now;
test("a request of 0 ns is recorded as 1 ns: max is 0.000001 ms",
  second.summary().count === 1 && second.summary().maxMs === 1e-6);
second.stop();
// A source check by shape: comments are removed first, and the call must be the one
// that returns. It cannot prove constant time; it only refuses a comparison that is
// written elsewhere and mentioned here.
const code = readFileSync(file(import.meta.dirname, "diag-copy.mts"), "utf8")
  .replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
test("the token is compared by `return timingSafeEqual(digest(..), digest(..))`",
  /return\s+timingSafeEqual\(digest\(given\),\s*digest\(expected\)\)/.test(code));
await Promise.all([orders, diag].map((s) => new Promise((r) => s.close(r))));
finish("GET /debug/timing: 100 requests in ms, guarded, stop() works",
  "add GET /debug/timing and startTiming() in diag-copy.mts (token guard, 401, 405)");
