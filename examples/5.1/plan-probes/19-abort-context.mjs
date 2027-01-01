// Probe 19: is the request context visible in a res "close" listener after a client abort?
import express from "express";
import { AsyncLocalStorage } from "node:async_hooks";
import { once } from "node:events";
const als = new AsyncLocalStorage();
const app = express();
const lines = [];
app.use((req, res, next) => als.run({ id: req.get("x-request-id") }, () => {
  res.on("close", () => lines.push(`unbound close: ${als.getStore()?.id ?? "LOST"}`));
  res.on("close", AsyncLocalStorage.bind(() => lines.push(`bound close:   ${als.getStore()?.id ?? "LOST"}`)));
  next();
}));
app.get("/ok", (req, res) => res.json({ ok: true }));
app.get("/slow", async (req, res) => { await new Promise((r) => setTimeout(r, 300)); res.json({}); });
const server = app.listen(0, "127.0.0.1"); await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await (await fetch(base + "/ok", { headers: { "x-request-id": "normal" } })).text(); await sleep(50);
const ac = new AbortController(); const p = fetch(base + "/slow", { headers: { "x-request-id": "aborted" }, signal: ac.signal }).catch(() => {});
await sleep(60); ac.abort(); await p; await sleep(400);
console.log(lines.join("\n")); server.close(); server.closeAllConnections();
