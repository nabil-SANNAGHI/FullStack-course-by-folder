// file: examples/4.7/exercises/ex-json/check-json.mjs
// Usage (repository root): node examples/4.7/exercises/ex-json/check-json.mjs
// Solution: SOLUTION=1, same command (checks examples/4.7/solutions/ex-json).
import { once } from "node:events";
import http from "node:http";
import { pathToFileURL } from "node:url";

const here = import.meta.dirname;
const dir = process.env["SOLUTION"] === "1" ? `${here}/../../solutions/ex-json` : here;
const url = pathToFileURL(`${dir}/json.mts`).href;
const { respondJson } = await import(url);
setTimeout(() => {
  console.log("FAIL: timed out after 30 s");
  process.exit(1);
}, 30_000).unref();

let ok = true;
const test = (name, pass) => {
  console.log(`${pass ? "ok  " : "FAIL"} ${name}`);
  ok &&= pass;
};

const second = { returned: undefined, threw: "nothing", errors: 0 };
const server = http.createServer((req, res) => {
  res.on("error", () => second.errors++);
  if (req.url === "/once") {
    respondJson(res, 201, { name: "caf\u00e9", tenant: "t1" });
    return;
  }
  respondJson(res, 200, { first: true });
  try {
    second.returned = respondJson(res, 500, { first: false });
  } catch (err) {
    second.threw = err.code ?? String(err);
  }
});
server.listen(0, "127.0.0.1");
await once(server, "listening", { signal: AbortSignal.timeout(5000) });
const base = `http://127.0.0.1:${server.address().port}`;

try {
  const a = await fetch(`${base}/once`, { signal: AbortSignal.timeout(5000) });
  const text = await a.text();
  const expected = '{"name":"caf\u00e9","tenant":"t1"}';
  test("the status and the JSON text", a.status === 201 && text === expected);
  const type = a.headers.get("content-type") ?? "";
  test("Content-Type says JSON", type.startsWith("application/json"));
  test(
    `Content-Length is the byte length (${Buffer.byteLength(text)})`,
    a.headers.get("content-length") === String(Buffer.byteLength(text)),
  );

  const b = await fetch(`${base}/twice`, { signal: AbortSignal.timeout(5000) });
  const bText = await b.text();
  test("a second call leaves the first answer alone", bText === '{"first":true}');
  test("a second call returns false and does not throw", second.returned === false);
  test("... and emits no error on the response", second.errors === 0);
} finally {
  server.closeAllConnections();
  server.close();
}
if (ok) console.log("PASS: one Content-Length reply, a second call refused");
else {
  console.log("FAIL: encode once, set Content-Length, test headersSent first");
  process.exitCode = 1;
}
