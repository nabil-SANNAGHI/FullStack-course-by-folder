// Probe 03: an error after the status line is written. Three error handlers: (a) none
// (default final handler), (b) a handler that calls next(err) when res.headersSent,
// (c) a handler that answers JSON without checking headersSent. Also: a rejected
// pipeline from a source that fails after one chunk.
import express from "express";
import http from "node:http";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
const variants = {
  a: (app) => {},
  b: (app) => app.use((err, _req, res, next) => {
    if (res.headersSent) { console.log("  b: headersSent, delegating with next(err)"); return next(err); }
    res.status(500).json({ b: err.message });
  }),
  c: (app) => app.use((err, _req, res, _next) => {
    try { res.status(500).json({ c: err.message }); }
    catch (e) { console.log(`  c: handler threw ${e.code}`); }
  }),
};
function failing() {
  let n = 0;
  return new Readable({ read() { if (n++ === 0) this.push("line-1\n"); else this.destroy(new Error("source broke")); } });
}
for (const [name, install] of Object.entries(variants)) {
  const app = express();
  app.get("/export", async (_req, res) => {
    res.status(200).type("application/x-ndjson");
    await pipeline(failing(), res);
  });
  app.get("/late", (_req, res) => { res.write("partial"); throw new Error("late throw"); });
  install(app);
  await new Promise((resolve) => {
    const s = http.createServer(app).listen(0, async () => {
      const port = s.address().port;
      for (const p of ["/export", "/late"]) {
        const seen = [];
        try {
          const r = await fetch(`http://127.0.0.1:${port}${p}`, { signal: AbortSignal.timeout(1500) });
          seen.push(`status ${r.status}`);
          seen.push(`body ${JSON.stringify(await r.text())}`);
        } catch (e) { seen.push(e.name === "TimeoutError" ? "no end of body within 1.5 s (client hangs)" : `fetch failed: ${e.cause?.message ?? e.message}`); }
        console.log(`${name} ${p}: ${seen.join(", ")}`);
      }
      s.closeAllConnections(); s.close(); resolve();
    });
  });
}
