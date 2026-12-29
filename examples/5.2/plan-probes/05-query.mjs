// Probe 05: req.query parsing (simple vs extended), reading and replacing req.query,
// req.params reassignment inside a route.
import express from "express";
import http from "node:http";
async function get(app, path) {
  return new Promise((resolve) => {
    const s = http.createServer(app).listen(0, async () => {
      const r = await fetch(`http://127.0.0.1:${s.address().port}${path}`);
      const out = await r.text(); s.close(); resolve(out);
    });
  });
}
const qs = "/q?a=1&a=2&b[c]=3&d[]=4&e=&f&limit=5&__proto__=x&limit=6&g=%E0%A4";
for (const mode of ["simple", "extended", "false-fn"]) {
  const app = express();
  if (mode === "extended") app.set("query parser", "extended");
  if (mode === "false-fn") app.set("query parser", (s) => ({ raw: s }));
  app.get("/q", (req, res) => res.json(req.query));
  console.log(mode, await get(app, qs));
}
// qs limits (extended): arrayLimit 20, depth 5, parameterLimit 1000 (qs README defaults)
{
  const app = express(); app.set("query parser", "extended");
  app.get("/q", (req, res) => res.json({ keys: Object.keys(req.query).length, type: typeof req.query.a, isArr: Array.isArray(req.query.a), len: req.query.a?.length }));
  const many = Array.from({ length: 30 }, (_, i) => `a[]=${i}`).join("&");
  console.log("extended 30 a[]:", await get(app, `/q?${many}`));
  const idx = Array.from({ length: 30 }, (_, i) => `a[${i}]=${i}`).join("&");
  console.log("extended a[0..29] index form:", await get(app, `/q?${idx}`));
  const lots = Array.from({ length: 1100 }, (_, i) => `k${i}=1`).join("&");
  console.log("extended 1100 keys:", await get(app, `/q?${lots}`));
}
{
  const app = express();
  app.get("/q", (req, res) => res.json({ keys: Object.keys(req.query).length }));
  const lots = Array.from({ length: 1100 }, (_, i) => `k${i}=1`).join("&");
  console.log("simple 1100 keys:", await get(app, `/q?${lots}`));
}
// replacing req.query / req.params
{
  const app = express();
  app.get("/p/:ref", (req, res, next) => {
    const out = {};
    try { req.query = { limit: 9 }; out.assignQuery = JSON.stringify(req.query); } catch (e) { out.assignQuery = `${e.constructor.name}: ${e.message}`; }
    console.log("after plain assignment:", JSON.stringify(req.query));
    try { Object.defineProperty(req, "query", { value: { limit: 9 }, configurable: true, enumerable: true }); out.defineQuery = JSON.stringify(req.query); } catch (e) { out.defineQuery = `${e.constructor.name}: ${e.message}`; }
    try { req.params = { ref: "REPLACED" }; out.assignParams = JSON.stringify(req.params); } catch (e) { out.assignParams = e.message; }
    res.locals.keep = 1; out.locals = Object.keys(res.locals);
    console.log("inside:", JSON.stringify(out)); next();
  }, (req, res) => res.json({ then: req.params.ref, query: req.query }));
  app.use((_e, _q, res, _n) => res.status(500).end());
  const s = await get(app, "/p/abc?limit=1"); console.log("replace:", s);
}
