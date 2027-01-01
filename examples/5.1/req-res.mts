// file: examples/5.1/req-res.mts
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, Response } from "express";

const app = express();
app.locals["service"] = "acme-orders";
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.locals["requestId"] = "r-1";
  next();
});
app.get("/info", (req: Request, res: Response) => {
  res.json({
    isIncomingMessage: req instanceof http.IncomingMessage,
    ownPrototype: Object.getPrototypeOf(req) === http.IncomingMessage.prototype,
    sameQueryTwice: req.query === req.query,
    query: req.query,
    header: [req.get("X-Demo"), req.header("x-demo")],
    ip: req.ip,
    protocol: req.protocol,
    locals: [app.locals["service"], res.locals["requestId"]],
  });
});

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  const url = `http://127.0.0.1:${port}/info?a=1&a=2&b[c]=3`;
  const res = await fetch(url, { headers: { "X-Demo": "v" } });
  console.log(res.status);
  const body = (await res.json()) as Record<string, unknown>;
  for (const [key, value] of Object.entries(body)) {
    console.log(key.padEnd(18), JSON.stringify(value));
  }
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
