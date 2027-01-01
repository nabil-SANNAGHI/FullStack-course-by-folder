// Probe 10: an Express app inside http.createServer, with the Part 04 probes and drain.
import express from "express";
import http from "node:http";
import { once } from "node:events";
import { withContext, getContext, bindContext } from "../../../acme-orders/server/src/context/request-context.mts";
import { createHealth, withProbes } from "../../../acme-orders/server/src/http/probes.mts";
import { drainServer } from "../../../acme-orders/server/src/http/drain.mts";
const app = express();
const lines = [];
app.use((req, res, next) => {
  withContext({ requestId: req.get("x-request-id") ?? "gen", tenantId: "t1" }, () => {
    res.setHeader("x-request-id", getContext().requestId);
    res.on("close", () => lines.push(`unbound close: ${getContext()?.requestId ?? "LOST"}`));
    res.on("finish", bindContext(() => lines.push(`bound finish: ${getContext()?.requestId ?? "LOST"}`)));
    next();
  });
});
app.get("/slow", (req, res) => { setTimeout(() => res.json({ done: true }), 300); });
app.get("/fast", (req, res) => res.json({ ok: true }));
const server = http.createServer({ keepAliveTimeout: 777, headersTimeout: 5000 }, app);
const health = createHealth();
withProbes(server, health);
health.markReady();
server.listen(0, "127.0.0.1"); await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
const show = async (label, p, init) => { const r = await fetch(base + p, init); console.log(label.padEnd(18), r.status, (await r.text()).slice(0, 60), "| connection:", r.headers.get("connection"), "| x-request-id:", r.headers.get("x-request-id")); };
await show("livez", "/livez"); await show("readyz", "/readyz"); await show("fast (Express)", "/fast", { headers: { "x-request-id": "abc" } });
console.log("keepAliveTimeout:", server.keepAliveTimeout, "headersTimeout:", server.headersTimeout);
const slow = fetch(base + "/slow", { headers: { "x-request-id": "slow-1" } });
await new Promise((r) => setTimeout(r, 50));
health.markDraining();
const t0 = performance.now();
const drained = drainServer(server, { timeoutMs: 2000 });
await show("readyz draining", "/readyz").catch((e) => console.log("readyz while draining:", e.cause?.code ?? e.message));
const s = await slow; console.log("in-flight slow:", s.status, await s.text(), "connection:", s.headers.get("connection"));
console.log("drain result:", JSON.stringify(await drained), "waited >= 250ms:", performance.now() - t0 >= 250);
console.log(lines.join("\n"));
