// Probe 09: mounting a router under a prefix: matching rules, req.baseUrl, req.route,
// two versions, and the layers (404, error handler) that stay outside the prefix.
import express from "express";
import http from "node:http";
const orders = (tag) => {
  const r = express.Router({ strict: true, caseSensitive: true });
  r.get("/orders/:ref", (req, res) => res.json({ tag, base: req.baseUrl, url: req.url, orig: req.originalUrl, route: req.route.path, ref: req.params.ref }));
  r.get("/orders", (req, res) => res.json({ tag, base: req.baseUrl, route: req.route.path }));
  return r;
};
const app = express();
if (process.argv[2] === "strict") { app.enable("case sensitive routing"); app.enable("strict routing"); }
app.use("/v1", orders("v1"));
app.use("/v2", orders("v2"));
app.use((_req, res) => res.status(404).json({ nf: true }));
const s = http.createServer(app).listen(0); await new Promise((r) => s.once("listening", r));
const port = s.address().port;
for (const p of ["/v1/orders/A", "/v2/orders", "/orders", "/v1", "/v1/", "/v10/orders", "/v1orders", "/V1/orders", "/v1/orders/", "/v1/orders/A%2FB"]) {
  const r = await fetch(`http://127.0.0.1:${port}${p}`); console.log(p.padEnd(18), r.status, (await r.text()).slice(0, 110));
}
console.log("layer shapes:", app.router.stack.map((l) => `${l.name}:${l.matchers?.length ?? "?"}`).join(" "));
console.log("listRoutes:", JSON.stringify(app.router.listRoutes?.().map((e) => ({ path: e.path, hasRouter: e.router !== undefined }))));
s.close();
