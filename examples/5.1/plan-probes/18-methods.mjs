// Probe 18: HEAD and OPTIONS on routes that have .all(), and with no .all().
import express from "express"; import { once } from "node:events";
const app = express(); const r = express.Router({ strict: true, caseSensitive: true });
r.route("/with-all").get((q, s) => s.send("g")).all((q, s) => s.set("Allow", "GET").status(405).end());
r.route("/no-all").get((q, s) => s.send("g"));
app.use(r);
const server = app.listen(0, "127.0.0.1"); await once(server, "listening"); const base = `http://127.0.0.1:${server.address().port}`;
for (const [m, p] of [["HEAD", "/with-all"], ["OPTIONS", "/with-all"], ["POST", "/with-all"], ["HEAD", "/no-all"], ["OPTIONS", "/no-all"], ["POST", "/no-all"]]) {
  const x = await fetch(base + p, { method: m }); console.log(`${m} ${p}`.padEnd(20), x.status, "allow:", x.headers.get("allow"));
}
server.close();
