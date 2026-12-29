// Probe 13: a throw inside a callback (not awaited) is outside Express's reach: the
// Part 04 process handler logs it and exits 1 (Section 4.8.10). Run as a child.
import express from "express";
import http from "node:http";
import { createLogger } from "../../../acme-orders/server/src/log/logger.mts";
import { installProcessHandlers } from "../../../acme-orders/server/src/process-handlers.mts";
import { writeSync } from "node:fs";
installProcessHandlers({ log: createLogger({ sink: (l) => writeSync(1, `${JSON.parse(l).msg} origin=${JSON.parse(l).origin}\n`) }) });
const app = express();
app.get("/cb", (_req, res) => { setTimeout(() => { throw new Error("in a timer"); }, 10); res.send("sent"); });
app.get("/forgot", async (_req, res) => { Promise.reject(new Error("forgotten promise")); res.send("sent"); });
const s = http.createServer(app).listen(0, async () => {
  const path = process.argv[2];
  const r = await fetch(`http://127.0.0.1:${s.address().port}${path}`);
  console.log(`client got ${r.status} ${await r.text()}`);
});
