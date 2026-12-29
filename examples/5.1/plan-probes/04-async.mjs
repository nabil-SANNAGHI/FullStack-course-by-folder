// Probe 4: an async handler that rejects, in whatever Express is installed next to this file.
import express from "express";
import http from "node:http";
import { once } from "node:events";
import { createRequire } from "node:module";
const version = createRequire(import.meta.url)("express/package.json").version;
process.on("unhandledRejection", (e) => console.log("  [process] unhandledRejection:", e?.message ?? e));
const app = express();
app.get("/async-throw", async () => { throw new Error("async boom"); });
app.get("/async-reject-undefined", async () => Promise.reject(undefined));
app.get("/sync-throw", () => { throw new Error("sync boom"); });
app.get("/returns-promise-ok", () => Promise.resolve("ignored"));
app.use((err, req, res, next) => { res.status(500).send(`handled: ${err?.message ?? err}`); });
const server = http.createServer(app); server.listen(0, "127.0.0.1"); await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
console.log("express", version);
for (const p of ["/sync-throw", "/async-throw", "/async-reject-undefined"]) {
  try { const r = await fetch(base + p, { signal: AbortSignal.timeout(1500) }); console.log(p, r.status, await r.text()); }
  catch (e) { console.log(p, "no answer:", e.name); }
}
server.closeAllConnections(); server.close();
