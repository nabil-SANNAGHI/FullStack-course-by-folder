// Probe 6: req.body without a parser, express.json options, content-type, limits.
import express from "express";
import { once } from "node:events";
const app = express();
app.post("/raw", (req, res) => res.json({ body: req.body ?? "undefined", type: typeof req.body }));
app.post("/json", express.json({ limit: 20 }), (req, res) => res.json({ body: req.body ?? "undefined", type: typeof req.body }));
app.post("/strict", express.json({ strict: true }), (req, res) => res.json({ body: req.body ?? "undefined" }));
app.post("/lax", express.json({ strict: false }), (req, res) => res.json({ body: req.body ?? "undefined" }));
app.post("/form", express.urlencoded(), (req, res) => res.json({ body: req.body ?? "undefined", proto: Object.getPrototypeOf(req.body) === null }));
app.post("/text", express.text(), (req, res) => res.json({ body: req.body ?? "undefined" }));
app.post("/bytes", express.raw(), (req, res) => res.json({ isBuffer: Buffer.isBuffer(req.body), n: req.body?.length }));
app.use((err, req, res, next) => { res.status(err.status ?? 500).json({ name: err.name, type: err.type, status: err.status, expose: err.expose, message: err.message }); });
const server = app.listen(0, "127.0.0.1"); await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
async function go(label, path, body, ct) {
  const r = await fetch(base + path, { method: "POST", body, headers: ct ? { "content-type": ct } : {} });
  console.log(label.padEnd(34), r.status, (await r.text()).slice(0, 170));
}
await go("no parser, json body", "/raw", '{"a":1}', "application/json");
await go("json ok", "/json", '{"a":1}', "application/json");
await go("json over limit (20 bytes)", "/json", JSON.stringify({ a: "x".repeat(40) }), "application/json");
await go("json wrong content-type", "/json", '{"a":1}', "text/plain");
await go("json no content-type", "/json", '{"a":1}');
await go("json bad syntax", "/json", '{"a":', "application/json");
await go("json empty body, json type", "/json", "", "application/json");
await go("strict: top-level string", "/strict", '"hi"', "application/json");
await go("lax: top-level string", "/lax", '"hi"', "application/json");
await go("urlencoded", "/form", "a=1&b[c]=2&a=3", "application/x-www-form-urlencoded");
await go("text", "/text", "plain", "text/plain");
await go("raw", "/bytes", "abc", "application/octet-stream");
server.close();
