// file: examples/5.1/hang.mts
import { once } from "node:events";
import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, Response } from "express";

const app = express();
app.get("/hang", (_req: Request, _res: Response, _next: NextFunction) => {
  // forgets to answer and forgets next()
});

const server = http.createServer(
  { requestTimeout: 400, connectionsCheckingInterval: 100 },
  app,
);
server.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  const socket = net.connect(port, "127.0.0.1");
  let bytes = 0;
  let closed = false;
  socket.on("data", (chunk: Buffer) => (bytes += chunk.length));
  socket.on("close", () => (closed = true));
  await once(socket, "connect");
  socket.write("GET /hang HTTP/1.1\r\nHost: x\r\n\r\n");
  await new Promise((resolve) => setTimeout(resolve, 1500));
  console.log("requestTimeout 400 ms; after 1500 ms:");
  console.log("  bytes received:", bytes);
  console.log("  server closed the socket:", closed);
  socket.destroy();
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
