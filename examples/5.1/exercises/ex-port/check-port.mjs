// file: examples/5.1/exercises/ex-port/check-port.mjs
// Usage (repository root): node examples/5.1/exercises/ex-port/check-port.mjs
// Solution: SOLUTION=1, same command (checks examples/5.1/solutions/ex-port).
// One server on port 0, loopback only, closed before the end.
import express from "express";
import { finish, load, test } from "../harness.mjs";

const { filesRouter } = await load(import.meta.dirname, "files-router.mts");
let outcome = "text";
const app = express();
app.set("env", "test");
try {
  app.use(filesRouter(async (path) => {
    if (outcome === "reject") return Promise.reject(undefined);
    if (outcome === "throw") throw new Error(`no ${path}`);
    return `text of ${path}`;
  }));
} catch (error) {
  test(`the router is built under Express 5 (${error.message.split(";")[0]})`, false);
  finish("", "filesRouter: no Express 4 path may be left");
}
const server = app.listen(0, "127.0.0.1");
await new Promise((resolve) => server.once("listening", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const get = async (path, init) => {
  const res = await fetch(base + path, init);
  return { status: res.status, text: await res.text() };
};
try {
  const deep = await get("/files/a/b");
  test("GET /files/a/b: {path: a/b, text}", deep.status === 200 &&
    deep.text === "{\"path\":\"a/b\",\"text\":\"text of a/b\"}");
  const one = await get("/files/x.txt");
  test("GET /files/x.txt: one segment", one.status === 200 &&
    one.text === "{\"path\":\"x.txt\",\"text\":\"text of x.txt\"}");
  test("GET /files alone is not a route: 404", (await get("/files")).status === 404);
  const some = await get("/orders/PO-1");
  test("GET /orders/PO-1: {ref: PO-1}",
    some.status === 200 && some.text === "{\"ref\":\"PO-1\"}");
  const none = await get("/orders");
  test("GET /orders: {ref: null}",
    none.status === 200 && none.text === "{\"ref\":null}");
  const post = await get("/orders", { method: "POST" });
  test("POST /orders: status 201 and {created: true}",
    post.status === 201 && post.text === "{\"created\":true}");
  outcome = "throw";
  test("a load that throws: 500", (await get("/files/a")).status === 500);
  outcome = "reject";
  test("a load that rejects with no value: 500, not a fall through to 404",
    (await get("/files/a")).status === 500);
} finally {
  server.closeAllConnections();
  server.close();
}
finish("the router builds under Express 5 and answers as before",
  "filesRouter: /files/*splat, /orders{/:ref}, status then body, no wrapper");
