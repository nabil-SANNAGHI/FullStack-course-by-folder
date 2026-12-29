// Probe 07: a layer before express.json() that refuses a declared Content-Length over
// the limit answers at once (the Part 04 readBody rule), through an error handler.
import express from "express";
import http from "node:http";
import net from "node:net";
const LIMIT = 20;
const app = express();
const guard = (req, _res, next) => {
  const declared = Number(req.headers["content-length"] ?? 0);
  if (declared > LIMIT) return next(Object.assign(new Error("body over limit"), { status: 413, code: "BODY_TOO_LARGE" }));
  next();
};
app.post("/j", guard, express.json({ limit: LIMIT }), (req, res) => res.json({ ok: true }));
app.use((err, _req, res, _next) => res.status(err.status ?? 500).set("connection", "close").json({ code: err.code ?? "X" }));
const s = http.createServer(app).listen(0); await new Promise((r) => s.once("listening", r));
const port = s.address().port;
function raw(head, bodyLater) {
  return new Promise((resolve) => {
    const t0 = performance.now(); let got = ""; let done = false;
    const finish = (m) => { if (!done) { done = true; resolve(m); c.destroy(); } };
    const c = net.connect(port, "127.0.0.1", () => c.write(head));
    c.on("data", (d) => { got += d; if (got.includes("\r\n\r\n")) finish(`${got.split("\r\n")[0]} (fast: ${performance.now() - t0 < 300})`); });
    setTimeout(() => finish("no status line within 1500 ms"), 1500);
  });
}
console.log("declared 1000, none sent:", await raw("POST /j HTTP/1.1\r\nHost: x\r\ncontent-type: application/json\r\ncontent-length: 1000\r\n\r\n"));
console.log("chunked, over limit (no length declared):", await new Promise((resolve) => {
  const t0 = performance.now(); let got = "";
  const c = net.connect(port, "127.0.0.1", () => {
    c.write("POST /j HTTP/1.1\r\nHost: x\r\ncontent-type: application/json\r\ntransfer-encoding: chunked\r\n\r\n");
    c.write("32\r\n" + "x".repeat(50) + "\r\n"); // 50 bytes, no terminating chunk
  });
  c.on("data", (d) => { got += d; if (got.includes("\r\n\r\n")) { resolve(`${got.split("\r\n")[0]} (fast: ${performance.now() - t0 < 300})`); c.destroy(); } });
  setTimeout(() => { resolve("no status line within 1500 ms"); c.destroy(); }, 1500);
}));
s.closeAllConnections(); s.close();
