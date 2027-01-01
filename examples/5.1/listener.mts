// file: examples/5.1/listener.mts
import { once } from "node:events";
import http from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";

const app = express();
app.get("/health", (_req: Request, res: Response) => {
  res.json({ status: "ok" });
});
console.log("typeof app:", typeof app, "| app.length:", app.length);
console.log("app.close:", typeof Reflect.get(app, "close"));

const options = { keepAliveTimeout: 1234, headersTimeout: 5000 };
const server = http.createServer(options, app);
console.log("request listeners:", server.listenerCount("request"));
console.log("keepAliveTimeout:", server.keepAliveTimeout);
console.log("headersTimeout:", server.headersTimeout);

const viaListen = app.listen(0, "127.0.0.1");
console.log("app.listen returns http.Server:", viaListen instanceof http.Server);
console.log("its keepAliveTimeout:", viaListen.keepAliveTimeout);
await once(viaListen, "listening");

try {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  const res = await fetch(`http://127.0.0.1:${port}/health`);
  console.log(res.status, await res.text());
} finally {
  server.closeAllConnections();
  viaListen.closeAllConnections();
  server.close();
  viaListen.close();
  await Promise.all([once(server, "close"), once(viaListen, "close")]);
}
