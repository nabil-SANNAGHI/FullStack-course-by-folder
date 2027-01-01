// file: examples/5.1/abort.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, Response } from "express";

const events: string[] = [];
const app = express();
app.use((req: Request, res: Response, next: NextFunction) => {
  res.on("finish", () => events.push("res finish"));
  res.on("close", () => events.push("res close"));
  req.on("close", () => events.push("req close"));
  next();
});
app.get("/slow", async (_req: Request, res: Response) => {
  await new Promise((resolve) => setTimeout(resolve, 300));
  events.push(`handler resumed: destroyed ${res.destroyed}, ended ${res.writableEnded}`);
});

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  const controller = new AbortController();
  const request = fetch(`http://127.0.0.1:${port}/slow`, { signal: controller.signal });
  const outcome = request.then(() => "answered", (error: Error) => error.name);
  await new Promise((resolve) => setTimeout(resolve, 60));
  controller.abort();
  console.log("client:", await outcome);
  for (let i = 0; i < 20 && events.length < 3; i++) {
    await new Promise((resolve) => setTimeout(resolve, 50)); // bounded: 1 s
  }
  for (const line of events) console.log(line);
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
