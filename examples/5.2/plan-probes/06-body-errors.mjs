// Probe 06: the error objects express.json() hands to next(err), and what a custom
// error handler can read from them. Then the declared-length case with and without
// an error handler (Section 5.1.7 showed the default final handler waiting).
import express from "express";
import http from "node:http";
import net from "node:net";
const seen = [];
const app = express();
app.post("/j", express.json({ limit: 20 }), (req, res) => res.json({ body: req.body }));
app.use((err, _req, res, _next) => {
  seen.push({ name: err.name, ctor: err.constructor.name, status: err.status, statusCode: err.statusCode, type: err.type, expose: err.expose, hasBody: "body" in err, msg: err.message.slice(0, 60) });
  res.status(err.status ?? 500).json({ type: err.type ?? null });
});
const s = http.createServer(app).listen(0);
await new Promise((r) => s.once("listening", r));
const port = s.address().port;
const post = (body, headers = {}) => fetch(`http://127.0.0.1:${port}/j`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body });
console.log("too big:", (await post(JSON.stringify({ a: "x".repeat(50) }))).status);
console.log("bad json:", (await post("{bad")).status);
console.log("strict top-level string:", (await post('"hi"')).status);
console.log("charset:", (await post("{}", { "content-type": "application/json; charset=utf-32" })).status);
console.log("encoding:", (await post("{}", { "content-encoding": "br" })).status);
for (const e of seen) console.log(JSON.stringify(e));
// content-length lies (shorter body than declared) and a request that aborts mid-body
function raw(lines, closeAfterMs) {
  return new Promise((resolve) => {
    const t0 = Date.now(); let got = "";
    const c = net.connect(port, "127.0.0.1", () => c.write(lines));
    c.on("data", (d) => { got += d; if (got.includes("\r\n\r\n") && !got.startsWith("x")) { resolve(`${got.split("\r\n")[0]} after ${Date.now() - t0 < 300 ? "<300" : ">=300"} ms`); c.destroy(); } });
    c.on("close", () => resolve(got === "" ? "no bytes, closed" : got.split("\r\n")[0]));
    setTimeout(() => { if (!got) { resolve("no status line within " + closeAfterMs + " ms"); c.destroy(); } }, closeAfterMs);
  });
}
console.log("declared 1000, sent 0, with error handler:", await raw("POST /j HTTP/1.1\r\nHost: x\r\ncontent-type: application/json\r\ncontent-length: 1000\r\n\r\n", 1500));
s.closeAllConnections(); s.close();
// the same without any error handler
const app2 = express();
app2.post("/j", express.json({ limit: 10 }), (_q, res) => res.end());
const s2 = http.createServer(app2).listen(0); await new Promise((r) => s2.once("listening", r));
const port2 = s2.address().port;
const r2 = await new Promise((resolve) => {
  let got = "";
  const c = net.connect(port2, "127.0.0.1", () => c.write("POST /j HTTP/1.1\r\nHost: x\r\ncontent-type: application/json\r\ncontent-length: 1000\r\n\r\n"));
  c.on("data", (d) => { got += d; });
  setTimeout(() => { resolve(got === "" ? "no status line within 1500 ms (default final handler)" : got.split("\r\n")[0]); c.destroy(); }, 1500);
});
console.log("declared 1000, sent 0, default final handler:", r2);
s2.closeAllConnections(); s2.close();
