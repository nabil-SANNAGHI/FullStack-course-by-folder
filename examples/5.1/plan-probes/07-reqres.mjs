// Probe 7: req/res extensions, settings, query parser, HEAD/OPTIONS, 405 through route().all.
import express from "express";
import http from "node:http";
import { once } from "node:events";
const app = express();
app.disable("x-powered-by");
app.locals.service = "acme";
app.use((req, res, next) => { res.locals.reqId = "r-1"; next(); });
app.get("/q", (req, res) => res.json({ query: req.query, same: req.query === req.query }));
app.get("/info", (req, res) => res.json({
  proto: Object.getPrototypeOf(req) === http.IncomingMessage.prototype,
  protoOfProto: Object.getPrototypeOf(Object.getPrototypeOf(req)) === http.IncomingMessage.prototype,
  resProtoOk: res instanceof http.ServerResponse, app: req.app === app, ip: req.ip, protocol: req.protocol,
  host: req.host, hostname: req.hostname, get: req.get("X-Demo"), header: req.header("x-demo"),
  locals: [app.locals.service, res.locals.reqId], path: req.path, accepts: req.accepts(["json", "html"]),
}));
app.get("/send", (req, res) => res.status(201).send({ n: 1 }));
app.get("/text", (req, res) => res.send("hello"));
app.get("/buf", (req, res) => res.send(Buffer.from("x")));
app.get("/num", (req, res) => { try { res.send(404); } catch (e) { res.status(500).send(String(e.message)); } });
app.get("/badstatus", (req, res) => { try { res.status(99.5); } catch (e) { res.send(e.name + ": " + e.message); } });
app.route("/orders").post((req, res) => res.sendStatus(201)).all((req, res) => { res.set("Allow", "POST"); res.status(405).json({ error: { code: "METHOD_NOT_ALLOWED" } }); });
app.get("/only-get", (req, res) => res.send("get"));
const server = app.listen(0, "127.0.0.1"); await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
const pick = (r) => ["allow", "content-type", "etag", "content-length", "x-powered-by", "location"].filter((h) => r.headers.has(h)).map((h) => `${h}=${r.headers.get(h)}`).join("; ");
async function go(label, path, init) { const r = await fetch(base + path, init); console.log(label.padEnd(24), r.status, (await r.text()).slice(0, 200), "|", pick(r)); }
await go("query simple", "/q?a=1&a=2&b[c]=3&d[]=4");
await go("info", "/info", { headers: { "X-Demo": "v" } });
await go("status+object", "/send");
await go("string", "/text");
await go("buffer", "/buf");
await go("send(404) number", "/num");
await go("status(99.5)", "/badstatus");
await go("POST /orders", "/orders", { method: "POST" });
await go("GET /orders (all)", "/orders");
await go("HEAD /only-get", "/only-get", { method: "HEAD" });
await go("OPTIONS /only-get", "/only-get", { method: "OPTIONS" });
await go("POST /only-get", "/only-get", { method: "POST" });
await go("GET /nowhere", "/nowhere");
server.close();
app.set("query parser", "extended");
const s2 = app.listen(0, "127.0.0.1"); await once(s2, "listening");
const r = await fetch(`http://127.0.0.1:${s2.address().port}/q?a=1&a=2&b[c]=3&d[]=4`);
console.log("query extended".padEnd(24), r.status, await r.text());
s2.close();
