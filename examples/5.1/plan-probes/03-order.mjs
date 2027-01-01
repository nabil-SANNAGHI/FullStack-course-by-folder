// Probe 3: order, next(), next("route"), next("router"), next(err), mount path.
import express from "express";
import http from "node:http";
import { once } from "node:events";
const trail = [];
const mw = (n) => (req, res, next) => { trail.push(`${n}:${req.method} url=${req.url} base=${req.baseUrl} orig=${req.originalUrl}`); next(); };
const app = express();
app.use(mw("A"));
app.get("/x", mw("B1"), (req, res, next) => { trail.push("B2 next('route')"); next("route"); }, mw("never"));
app.get("/x", (req, res) => { trail.push("C handler"); res.send("c"); });
const r = express.Router();
r.use(mw("R-use"));
r.get("/y", (req, res, next) => next("router"));
app.use("/m", r);
app.use("/m", (req, res) => res.send("after router: " + req.url));
app.get("/boom", (req, res, next) => next(new Error("boom")));
app.use((err, req, res, next) => { trail.push(`ERR ${err.message}`); res.status(500).send("err"); });
const server = app.listen(0, "127.0.0.1"); await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
for (const p of ["/x", "/m/y?q=1", "/boom"]) { trail.length = 0; const r = await fetch(base + p); console.log(p, "->", r.status, await r.text()); console.log("  " + trail.join("\n  ")); }
server.close();
