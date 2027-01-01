// Probe 13: send twice, client abort during a slow async handler, final handler and NODE_ENV.
import express from "express";
import http from "node:http";
import { once } from "node:events";
const app = express();
const events = [];
app.use((req, res, next) => { for (const e of ["finish", "close"]) res.on(e, () => events.push(`res:${e}`)); req.on("close", () => events.push("req:close")); next(); });
app.get("/twice", (req, res) => { res.json({ n: 1 }); res.json({ n: 2 }); });
app.get("/slow", async (req, res) => { await new Promise((r) => setTimeout(r, 200)); events.push(`handler resumed, destroyed=${res.destroyed}, writableEnded=${res.writableEnded}`); res.json({ late: true }); });
app.use((req, res) => res.status(404).json({ error: { code: "NOT_FOUND" } }));
const server = http.createServer(app); server.listen(0, "127.0.0.1"); await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
events.length = 0; const a = await fetch(base + "/twice"); console.log("/twice ->", a.status, await a.text(), "| events:", events.join(", "));
await sleep(30); console.log("  later events:", events.join(", "));
events.length = 0; const ac = new AbortController(); const p = fetch(base + "/slow", { signal: ac.signal }).catch((e) => e.name);
await sleep(50); ac.abort(); console.log("client:", await p); await sleep(300); console.log("/slow aborted ->", events.join(" | "));
server.closeAllConnections(); server.close();
