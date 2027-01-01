// Probe 9b: the same chain, a body that arrives in two packets 100 ms apart.
import express from "express";
import http from "node:http";
import { once } from "node:events";
import { withContext, getContext } from "../../../acme-orders/server/src/context/request-context.mts";
const app = express();
app.use((req, res, next) => { withContext({ requestId: req.get("x-request-id"), tenantId: "t1" }, next); });
app.post("/json", express.json(), (req, res) => res.json({ ctx: getContext()?.requestId ?? null, body: req.body }));
const server = app.listen(0, "127.0.0.1"); await once(server, "listening");
const port = server.address().port;
const out = await new Promise((resolve) => {
  const rq = http.request({ port, host: "127.0.0.1", method: "POST", path: "/json", headers: { "content-type": "application/json", "x-request-id": "slow-1", "transfer-encoding": "chunked" } }, (res) => { let t = ""; res.on("data", (d) => t += d); res.on("end", () => resolve(`${res.statusCode} ${t}`)); });
  rq.write('{"a":'); setTimeout(() => rq.end("1}"), 100);
});
console.log(out);
server.close();
