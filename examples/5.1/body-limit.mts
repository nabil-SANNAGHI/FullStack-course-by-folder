// file: examples/5.1/body-limit.mts
import { once } from "node:events";
import http from "node:http";
import net from "node:net";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { readBody } from "./body-cut.mts";

const LIMIT = 10;
const app = express();
app.set("env", "test");
const done = (_req: Request, res: Response) => {
  res.json({ ok: true });
};
// calls the parser with our own next, to look at the error it passes on
const peek = (req: Request, res: Response, next: NextFunction) => {
  express.json({ limit: LIMIT })(req, res, (error?: unknown) => {
    const { type, status, expose } = (error ?? {}) as Record<string, unknown>;
    console.log("next received:", JSON.stringify({ type, status, expose }));
    next(error);
  });
};
app.post("/peek", peek, done);
app.post("/json", express.json({ limit: LIMIT }), done);

const cut = http.createServer(async (req, res) => {
  try {
    await readBody(req, LIMIT);
    res.end("ok");
  } catch {
    res.writeHead(413, { Connection: "close" }).end("too large");
  }
});
const viaExpress = http.createServer(app);

// declares 1000 bytes and sends none; after 1500 ms it sends them, if asked
async function declared(server: http.Server, thenSend: boolean): Promise<string[]> {
  const { port } = server.address() as AddressInfo;
  const socket = net.connect(port, "127.0.0.1");
  let got = "";
  socket.on("data", (chunk: Buffer) => (got += chunk.toString("latin1")));
  await once(socket, "connect");
  socket.write("POST /json HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\n");
  socket.write("Content-Length: 1000\r\n\r\n");
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const lines = [got.split("\r\n")[0] || "no bytes in 1500 ms"];
  if (thenSend && got === "") {
    socket.write("x".repeat(1000));
    await new Promise((resolve) => setTimeout(resolve, 500));
    lines.push(`${got.split("\r\n")[0]} (after the 1000 bytes were sent)`);
  }
  socket.destroy();
  return lines;
}

for (const server of [cut, viaExpress]) server.listen(0, "127.0.0.1");
await Promise.all([once(cut, "listening"), once(viaExpress, "listening")]);
const base = `http://127.0.0.1:${(viaExpress.address() as AddressInfo).port}`;
try {
  const big = JSON.stringify({ a: "x".repeat(40) });
  for (const path of ["/peek", "/json"]) {
    const res = await fetch(base + path, {
      method: "POST",
      body: big,
      headers: { "content-type": "application/json" },
    });
    const page = /<pre>(.*?)(?:<br>|<\/pre>)/s.exec(await res.text())?.[1];
    console.log(`${path} ${big.length} bytes, sent in full ->`, res.status, page);
  }
  for (const line of await declared(viaExpress, true)) console.log("Express:", line);
  for (const line of await declared(cut, false)) console.log("readBody:", line);
} finally {
  for (const server of [cut, viaExpress]) {
    server.closeAllConnections();
    server.close();
  }
  await Promise.all([once(cut, "close"), once(viaExpress, "close")]);
}
