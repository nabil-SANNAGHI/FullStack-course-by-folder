// Probe 11: (1) a client that leaves during an export: what rejects, with what code, and
// whether the error handler still runs; (2) calling an app without a server: a fake
// IncomingMessage and ServerResponse built from node:http classes and a stream pair.
import express from "express";
import http from "node:http";
import { Readable, PassThrough } from "node:stream";
import { pipeline } from "node:stream/promises";
import { once } from "node:events";
{
  const app = express();
  let rejected;
  app.get("/export", async (_req, res) => {
    res.status(200).type("application/x-ndjson");
    const slow = Readable.from((async function* () { for (let i = 0; i < 1000; i++) { yield `line-${i}\n`; await new Promise((r) => setTimeout(r, 20)); } })());
    try { await pipeline(slow, res); } catch (e) { rejected = e; throw e; }
  });
  const seen = [];
  app.use((err, _req, res, _next) => { seen.push({ code: err.code, name: err.name, headersSent: res.headersSent, destroyed: res.destroyed, writable: res.writable }); res.destroy(); });
  const s = http.createServer(app).listen(0); await once(s, "listening");
  const ac = new AbortController();
  const res = await fetch(`http://127.0.0.1:${s.address().port}/export`, { signal: ac.signal });
  const reader = res.body.getReader(); await reader.read();
  ac.abort();
  await new Promise((r) => setTimeout(r, 200));
  console.log("handler rejection:", rejected?.code, rejected?.name);
  console.log("error handler saw:", JSON.stringify(seen));
  s.closeAllConnections(); s.close();
}
{
  // (2) no server, no port: an IncomingMessage over a PassThrough "socket"
  const app = express();
  app.get("/orders/:ref", (req, res) => res.status(200).json({ ref: req.params.ref, q: req.query }));
  const socket = new PassThrough();
  socket.remoteAddress = "127.0.0.1";
  const req = new http.IncomingMessage(socket);
  req.method = "GET"; req.url = "/orders/PO-1?limit=3"; req.headers = { host: "x" };
  const res = new http.ServerResponse(req);
  const chunks = [];
  const sink = new PassThrough(); sink.on("data", (c) => chunks.push(c));
  res.assignSocket?.(sink);
  const done = once(res, "finish");
  app(req, res);
  await done;
  const raw = Buffer.concat(chunks).toString();
  console.log("no-socket run:", JSON.stringify(raw.split("\r\n")[0]), "| body:", raw.split("\r\n\r\n")[1]);
}
