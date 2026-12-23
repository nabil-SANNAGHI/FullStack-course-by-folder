// file: examples/4.11/exercises/ex-drainz/check-drainz.mjs
// Usage (repository root): node examples/4.11/exercises/ex-drainz/check-drainz.mjs
// Solution: SOLUTION=1, same command (checks examples/4.11/solutions/ex-drainz).
// One server on port 0, loopback only; idle sockets are opened with node:net, and the
// server and every socket are closed before the end.
import { request, createServer } from "node:http";
import { connect } from "node:net";
import { finish, load, test } from "../harness.mjs";

const { withDrainz } = await load(import.meta.dirname, "drainz.mts");
const server = createServer(function orders(req, res) {
  res.writeHead(200, { "content-type": "text/plain" });
  res.end(this === server ? `orders ${req.url}` : "lost this");
});
withDrainz(server);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const open = () => new Promise((resolve) =>
  server.getConnections((_error, count) => resolve(count)));
const until = async (count) => {
  for (let i = 0; i < 100 && (await open()) !== count; i++) {
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};
const send = (method, path) => new Promise((resolve, reject) => {
  const req = request({ port, host: "127.0.0.1", method, path, agent: false,
    headers: { connection: "close" } }, (res) => {
    let text = "";
    res.on("data", (chunk) => { text += chunk; });
    res.on("end", () => resolve({ status: res.statusCode, headers: res.headers, text }));
  });
  req.on("error", reject);
  req.end();
});
const sockets = [];
try {
  const alone = await send("GET", "/drainz");
  test("GET /drainz alone: 200 and {\"open\":1}, the caller's own connection",
    alone.status === 200 && alone.text === "{\"open\":1}");
  test("content-type application/json, cache-control no-store, a content-length",
    alone.headers["content-type"] === "application/json" &&
    alone.headers["cache-control"] === "no-store" &&
    alone.headers["content-length"] === String(alone.text.length));
  for (let i = 0; i < 3; i++) {
    sockets.push(connect(port, "127.0.0.1"));
  }
  await until(3);
  test("three idle connections and the caller: {\"open\":4}",
    (await send("GET", "/drainz")).text === "{\"open\":4}");
  test("a query string does not matter",
    (await send("GET", "/drainz?x=1")).text === "{\"open\":4}");
  for (const socket of sockets) socket.destroy();
  await until(0);
  test("after the idle connections left: {\"open\":1} again",
    (await send("GET", "/drainz")).text === "{\"open\":1}");
  const head = await send("HEAD", "/drainz");
  test("HEAD /drainz: 200, a content-length, no body",
    head.status === 200 && head.text === "" &&
    Number(head.headers["content-length"]) > 0);
  const post = await send("POST", "/drainz");
  test("POST /drainz: 405 and allow: GET, HEAD",
    post.status === 405 && post.headers["allow"] === "GET, HEAD");
  const other = await send("GET", "/orders/1");
  test("another path reaches the listener that was there",
    other.status === 200 && other.text === "orders /orders/1");
  test("a target that is not a URL (\"//\") also reaches the listener that was there",
    (await send("GET", "//")).text === "orders //");
  test("/drainzz and /x/drainz are other paths, not /drainz",
    (await send("GET", "/drainzz")).text === "orders /drainzz" &&
    (await send("GET", "/x/drainz")).text === "orders /x/drainz");
  const real = server.getConnections.bind(server);
  server.getConnections = (callback) => callback(new Error("stub"), 0);
  const failed = await send("GET", "/drainz");
  server.getConnections = real;
  test("a getConnections error: 500 and {\"error\":\"unavailable\"}",
    failed.status === 500 && failed.text === "{\"error\":\"unavailable\"}");
} finally {
  for (const socket of sockets) socket.destroy();
  server.closeAllConnections();
  server.close();
}
finish("GET /drainz counts the open connections; other paths are untouched",
  "withDrainz: GET and HEAD /drainz answer {open} from getConnections; 405; 500; pass");
