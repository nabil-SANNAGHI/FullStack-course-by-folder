// Probe 12: contract differences between the Part 04 path switch and an Express router.
import express from "express";
import { once } from "node:events";
const mk = (opts) => {
  const app = express(); const r = express.Router(opts);
  r.route("/orders/export").get((q, s) => s.send("export")).all((q, s) => s.status(405).end());
  r.route("/orders/:ref").get((q, s) => s.json({ ref: q.params.ref })).all((q, s) => s.status(405).end());
  r.route("/orders").post((q, s) => s.status(201).end()).all((q, s) => s.status(405).end());
  app.use(r); app.use((q, s) => s.status(404).end("nf"));
  return app;
};
for (const [label, opts] of [["defaults", undefined], ["strict+caseSensitive", { strict: true, caseSensitive: true }]]) {
  const server = mk(opts).listen(0, "127.0.0.1"); await once(server, "listening");
  const base = `http://127.0.0.1:${server.address().port}`;
  const out = [];
  for (const [m, p] of [["GET", "/orders/"], ["GET", "/ORDERS/PO-1"], ["GET", "/orders/export"], ["GET", "/orders/export/"], ["GET", "/orders/a/b"], ["HEAD", "/orders/PO-1"], ["POST", "/orders/export"], ["GET", "/orders/PO-1/"]]) {
    const r = await fetch(base + p, { method: m }); out.push(`${m} ${p} -> ${r.status}`);
  }
  console.log(label.padEnd(22), out.join(" | "));
  server.close();
}
