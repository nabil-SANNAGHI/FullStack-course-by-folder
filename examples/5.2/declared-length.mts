// file: examples/5.2/declared-length.mts
import { once } from "node:events";
import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";
import express from "express";
import type { ErrorRequestHandler, NextFunction, Request, Response } from "express";

const LIMIT = 20;
let calls = 0; // how often our error handler ran during the current row
const handler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  calls++;
  const { status } = err as { status?: number };
  res.status(status ?? 500).set("connection", "close").json({ error: "refused" });
};
const declaredLength = (req: Request, _res: Response, next: NextFunction) => {
  const declared = Number(req.headers["content-length"] ?? 0);
  if (declared > LIMIT) return next(Object.assign(new Error("big"), { status: 413 }));
  next();
};
const done = (_req: Request, res: Response) => void res.json({ ok: true });

const app = express();
app.post("/plain", express.json({ limit: LIMIT }), done);
app.post("/guarded", declaredLength, express.json({ limit: LIMIT }), done);
app.use(handler);
const server = http.createServer(app).listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;

async function send(path: string, headers: string, first = "", later = "") {
  calls = 0;
  const socket = net.connect(port, "127.0.0.1");
  let got = "";
  socket.on("data", (data: Buffer) => (got += data.toString("latin1")));
  await once(socket, "connect");
  const head = `POST ${path} HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\n`;
  socket.write(`${head}${headers}\r\n\r\n${first}`);
  const status = async () => {
    for (let i = 0; i < 75 && got === ""; i++) {
      await new Promise((resolve) => setTimeout(resolve, 20)); // bounded: 1.5 s
    }
    return got.split(" ")[1] ?? "none in 1.5 s";
  };
  let line = `${await status()}, handler ran ${calls}x`;
  if (got === "" && later !== "") {
    socket.write(later);
    line += `; body sent: ${await status()}, handler ran ${calls}x`;
  }
  socket.destroy();
  return line;
}

const declared = "Content-Length: 1000";
const chunk = `32\r\n${"x".repeat(50)}\r\n`; // 50 bytes, no terminating chunk
console.log("custom handler :", await send("/plain", declared, "", "x".repeat(1000)));
console.log("length layer   :", await send("/guarded", declared));
const chunked = "Transfer-Encoding: chunked";
console.log("chunked, layer :", await send("/guarded", chunked, chunk));
server.closeAllConnections();
server.close();
await once(server, "close");
