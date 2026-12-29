// file: examples/5.1/exercises/ex-json/check-json.mjs
// Usage (repository root): node examples/5.1/exercises/ex-json/check-json.mjs
// Solution: SOLUTION=1, same command (checks examples/5.1/solutions/ex-json).
// One server on port 0, loopback only, closed before the end.
import express from "express";
import { request } from "node:http";
import { finish, load, test } from "../harness.mjs";

const { requireJson } = await load(import.meta.dirname, "require-json.mts");
let reached = 0;
const app = express();
app.use(requireJson);
app.use((req, res) => {
  reached++;
  req.resume();
  res.json({ reached: true });
});
const server = app.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const { port } = server.address();
const send = (method, type, body = "{}") => new Promise((resolve, reject) => {
  const headers = type === undefined ? {} : { "content-type": type };
  if (method !== "GET") headers["content-length"] = String(Buffer.byteLength(body));
  const req = request({ port, host: "127.0.0.1", method, path: "/x", headers,
    agent: false }, (res) => {
    let text = "";
    res.on("data", (chunk) => { text += chunk; });
    res.on("end", () => resolve({ status: res.statusCode, text, reached }));
  });
  req.on("error", reject);
  req.end(method === "GET" ? undefined : body);
});
try {
  const json = await send("POST", "application/json");
  test("application/json goes on: 200 from the next layer",
    json.status === 200 && json.reached === 1);
  const forms = await Promise.all([
    send("POST", "application/json; charset=utf-8"),
    send("POST", "APPLICATION/JSON"),
    send("POST", "application/vnd.acme.order+json"),
  ]);
  test("a charset, another case and a +json type also go on",
    forms.every((r) => r.status === 200) && reached === 4);
  const text = await send("POST", "text/plain");
  test("text/plain with a body: 415 and the error body, next not called",
    text.status === 415 && text.text === "{\"error\":\"UNSUPPORTED_MEDIA_TYPE\"}" &&
    reached === 4);
  const bare = await send("POST", undefined);
  test("a body with no Content-Type: 415", bare.status === 415 && reached === 4);
  const near = await Promise.all([send("PUT", "application/jsonx"),
    send("PATCH", "multipart/form-data; boundary=x")]);
  test("application/jsonx and multipart: 415 for PUT and PATCH too",
    near.every((r) => r.status === 415) && reached === 4);
  const get = await send("GET", undefined);
  test("a GET with no body goes on", get.status === 200 && reached === 5);
} finally {
  server.closeAllConnections();
  server.close();
}
finish("415 for a body that is not JSON; everything else goes on",
  "requireJson: 415 {error} when a body is not JSON (req.is); next() otherwise");
