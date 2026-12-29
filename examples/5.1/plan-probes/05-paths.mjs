// Probe 5: path syntax in Express 5 (path-to-regexp 8) and what req.params holds.
import express from "express";
import { once } from "node:events";
const patterns = ["/orders/:ref", "/files/*", "/files/*splat", "/orders/:ref?", "/orders{/:ref}",
  "/a/:x-:y", "/orders/:ref(\\d+)", "/files{/*splat}", "/:a/:b", "/o\\{x", "/{*splat}", "/orders/:ref.json"];
const app = express();
const built = [];
for (const p of patterns) {
  try { app.get(p, (req, res) => res.json(req.params)); built.push(p); console.log("ok    ", p); }
  catch (e) { console.log("THROWS", p, "->", e.message.split("\n")[0]); }
}
const server = app.listen(0, "127.0.0.1"); await once(server, "listening");
const base = `http://127.0.0.1:${server.address().port}`;
for (const u of ["/orders/PO-1", "/orders/PO%2F1", "/orders", "/files/a/b", "/files", "/a/1-2", "/orders/42.json", "/orders/%E0%A4%A"]) {
  const r = await fetch(base + u); const t = await r.text();
  console.log(u, "->", r.status, t.slice(0, 120).replace(/\s+/g, " "));
}
server.close();
