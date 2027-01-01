// file: examples/5.1/exercises/ex-timing/check-timing.mjs
// Usage (repository root): node examples/5.1/exercises/ex-timing/check-timing.mjs
// Solution: SOLUTION=1, same command (checks examples/5.1/solutions/ex-timing).
// One server on port 0, loopback only. No duration is asserted: only the shape of a
// line. The server waits for each response's `close` event, never for a delay.
import express from "express";
import { get } from "node:http";
import { finish, load, test } from "../harness.mjs";

const { timing } = await load(import.meta.dirname, "timing.mts");
const lines = [];
const closed = new Map();
const hold = new Map();
const api = express.Router();
api.use(timing((line) => lines.push(line)));
api.use((req, res, next) => {
  closed.set(req.originalUrl, new Promise((resolve) => res.once("close", resolve)));
  next();
});
api.get("/ok", (_req, res) => {
  res.json({ ok: true });
});
api.get("/missing", (_req, res) => {
  res.status(404).end();
});
api.get("/boom", () => {
  throw new Error("boom");
});
api.get("/slow", (req) => {
  hold.get("started")(req.originalUrl);
});
api.get("/partial", (req, res) => {
  res.write("part");
  hold.get("started")(req.originalUrl);
});
api.get("/big", (req, res) => {
  hold.get("started")(req.originalUrl);
  res.end(Buffer.alloc(32 * 1024 * 1024));
});
const app = express();
app.set("env", "test");
app.use("/api", api);
const server = app.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const { port } = server.address();
const call = (path) => new Promise((resolve, reject) => {
  get({ port, host: "127.0.0.1", path, agent: false }, (res) => {
    res.resume();
    res.on("end", resolve);
  }).on("error", reject);
});
const bounded = (promise) => Promise.race([promise,
  new Promise((resolve) => setTimeout(resolve, 5000, "timed out"))]);
try {
  for (const path of ["/api/ok", "/api/missing", "/api/boom"]) {
    await call(path);
    await bounded(closed.get(path));
  }
  await new Promise((resolve) => setImmediate(resolve));
  test("an answer logs one line: method, url, status, whole ms",
    lines[0] !== undefined && /^GET \/api\/ok 200 \d+ms$/.test(lines[0]));
  test("a 404 and a thrown error log their own status",
    /^GET \/api\/missing 404 \d+ms$/.test(lines[1] ?? "") &&
    /^GET \/api\/boom 500 \d+ms$/.test(lines[2] ?? ""));
  test("three requests, three lines", lines.length === 3);
  const aborts = [["/api/slow", "no headers sent"], ["/api/partial", "headers sent"],
    ["/api/big", "ended, not flushed"]];
  for (const [i, [path, label]] of aborts.entries()) {
    const started = new Promise((resolve) => hold.set("started", resolve));
    const client = get({ port, host: "127.0.0.1", path, agent: false });
    client.on("error", () => {});
    client.on("response", (res) => {
      res.on("error", () => {});
      if (path === "/api/big") res.once("data", () => client.destroy());
    });
    await bounded(started);
    if (path !== "/api/big") client.destroy();
    await bounded(closed.get(path));
    await new Promise((resolve) => setImmediate(resolve));
    test(`a client that leaves (${label}): one line with \`aborted\``,
      lines.length === 4 + i && new RegExp(`^GET ${path.replaceAll("/", "\\/")} ` +
        "aborted \\d+ms$").test(lines.at(-1) ?? ""));
  }
} finally {
  server.closeAllConnections();
  server.close();
}
finish("one line per request: the status, or aborted",
  "timing: one log line per request, written when `close` fires");
