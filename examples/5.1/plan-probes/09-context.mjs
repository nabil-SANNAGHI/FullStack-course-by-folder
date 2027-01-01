// Probe 9: where does the request context survive? withContext around next(), then a body parser.
import express from "express";
import { once } from "node:events";
import { withContext, getContext, bindContext } from "../../../acme-orders/server/src/context/request-context.mts";
const seen = [];
const app = express();
app.use((req, res, next) => { withContext({ requestId: req.get("x-request-id") ?? "none", tenantId: "t1" }, next); });
app.use((req, res, next) => { seen.push(["after ctx middleware", getContext()?.requestId]); next(); });
app.post("/before-parser", (req, res) => { res.json({ ctx: getContext()?.requestId ?? null }); });
app.post("/json", express.json(), (req, res) => { seen.push(["after express.json", getContext()?.requestId]); res.json({ ctx: getContext()?.requestId ?? null }); });
app.post("/bound", (req, res, next) => withContext({ requestId: "r", tenantId: "t" }, () => next()), express.json(), (req, res) => res.json({ ctx: getContext()?.requestId ?? null }));
// the fix: bind next to the context before the parser runs
const rebind = (req, res, next) => { const bound = bindContext(next); req.on("end", () => {}); next(); };
app.post("/async", async (req, res) => { await new Promise((r) => setTimeout(r, 10)); res.json({ ctx: getContext()?.requestId ?? null }); });
const server = app.listen(0, "127.0.0.1"); await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
for (const p of ["/before-parser", "/json", "/async"]) {
  const r = await fetch(base + p, { method: "POST", headers: { "x-request-id": "rid-" + p.slice(1), "content-type": "application/json" }, body: "{}" });
  console.log(p.padEnd(16), r.status, await r.text());
}
console.log(JSON.stringify(seen));
server.close();
