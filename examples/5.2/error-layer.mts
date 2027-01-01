// file: examples/5.2/error-layer.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";
import { errorLayer } from "./handle-error-cut.mts";
import type { Log } from "./handle-error-cut.mts";

const lines: string[] = [];
const log: Log = (level, message, fields) => {
  lines.push(`  log ${level} ${message} ${JSON.stringify(fields)}`);
};

const app = express();
app.use(express.json({ limit: 20 }));
app.post("/orders", (req: Request, res: Response) => {
  res.status(201).json({ received: req.body as unknown });
});
app.get("/boom", () => Promise.reject(new Error("db password is hunter2")));
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: { code: "NOT_FOUND" } });
});
app.use(errorLayer(log));

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
const url = `http://127.0.0.1:${port}`;
const json = { "content-type": "application/json" };
const calls: [string, string, string?][] = [
  ["POST", "/orders", '{"ref":"PO-1"}'],
  ["POST", "/orders", '{"ref":'],
  ["POST", "/orders", `{"ref":"${"x".repeat(30)}"}`],
  ["GET", "/nowhere"],
  ["GET", "/boom"],
];
for (const [method, path, body] of calls) {
  const init: RequestInit =
    body === undefined ? { method } : { method, body, headers: json };
  const res = await fetch(url + path, init);
  console.log(`${method} ${path} ${res.status} ${await res.text()}`);
  for (const line of lines.splice(0)) console.log(line);
}
server.close();
await once(server, "close");
