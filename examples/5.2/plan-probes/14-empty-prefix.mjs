// Probe 14: app.use("", router) and app.use("/", router) are the same as app.use(router);
// app.use("/v1/", router) (trailing slash) and a prefix without a leading slash.
import express from "express";
import http from "node:http";
for (const prefix of ["", "/", "/v1", "/v1/", "v1"]) {
  try {
    const app = express(); app.enable("case sensitive routing"); app.enable("strict routing");
    const r = express.Router({ strict: true, caseSensitive: true });
    r.get("/orders", (req, res) => res.json({ base: req.baseUrl }));
    app.use(prefix, r);
    const s = http.createServer(app).listen(0); await new Promise((x) => s.once("listening", x));
    const out = [];
    for (const p of ["/orders", "/v1/orders", "/v1orders"]) { const rs = await fetch(`http://127.0.0.1:${s.address().port}${p}`); out.push(`${p}=${rs.status}`); }
    console.log(JSON.stringify(prefix).padEnd(6), out.join(" ")); s.close();
  } catch (e) { console.log(JSON.stringify(prefix), "throws", e.message); }
}
