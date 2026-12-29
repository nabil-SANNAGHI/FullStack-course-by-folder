// Probe 01: error-handling middleware is detected by arity (fn.length === 4).
import express from "express";
import http from "node:http";
const log = [];
function run(app) {
  return new Promise((resolve) => {
    const s = http.createServer(app).listen(0, async () => {
      const port = s.address().port;
      const out = [];
      for (const path of ["/ok", "/throw", "/next-err", "/string", "/status"]) {
        const r = await fetch(`http://127.0.0.1:${port}${path}`);
        out.push(`${path} -> ${r.status} ${(await r.text()).slice(0, 60).replace(/\n/g, " ")}`);
      }
      s.close(); resolve(out);
    });
  });
}
function routes(app) {
  app.get("/ok", (_q, r) => r.send("ok"));
  app.get("/throw", () => { throw new Error("boom"); });
  app.get("/next-err", (_q, _r, next) => next(new Error("via next")));
  app.get("/string", () => { throw "just a string"; });
  app.get("/status", () => { const e = new Error("gone"); e.status = 410; throw e; });
}
// A: four parameters, mounted last
{
  const app = express(); routes(app);
  const h = (err, _req, res, _next) => res.status(500).json({ handled: String(err?.message ?? err) });
  console.log("handler.length", h.length);
  app.use(h);
  console.log("A four params last:\n " + (await run(app)).join("\n "));
}
// B: three parameters (err, req, res): treated as normal middleware, never receives err
{
  const app = express(); routes(app);
  const h = (err, _req, res) => res.status(500).json({ handled: String(err?.message ?? err) });
  console.log("handler.length", h.length);
  app.use(h);
  console.log("B three params:\n " + (await run(app)).join("\n "));
}
// C: four parameters declared with a default value (length counts only before it)
{
  const app = express(); routes(app);
  const h = (err, _req, res, _next = undefined) => res.status(500).json({ handled: String(err?.message ?? err) });
  console.log("handler.length with default", h.length);
  app.use(h);
  console.log("C default on 4th:\n " + (await run(app)).join("\n "));
}
// D: error handler mounted BEFORE the routes: never reached
{
  const app = express();
  const h = (err, _req, res, _next) => res.status(500).json({ handled: String(err?.message ?? err) });
  app.use(h); routes(app);
  console.log("D before routes:\n " + (await run(app)).join("\n "));
}
// E: rest parameters
{
  const app = express(); routes(app);
  const h = (...args) => args[2].status(500).json({ handled: String(args[0]?.message ?? args[0]) });
  console.log("handler.length rest", h.length);
  app.use(h);
  console.log("E rest params:\n " + (await run(app)).join("\n "));
}
