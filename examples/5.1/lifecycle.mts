// file: examples/5.1/lifecycle.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, Response } from "express";

const trail: string[] = [];
const app = express();
app.use((req: Request, res: Response, next: NextFunction) => {
  trail.push(`middleware: headersSent ${res.headersSent}`);
  res.on("finish", () => trail.push(`res finish: headersSent ${res.headersSent}`));
  res.on("close", () => trail.push("res close"));
  req.on("close", () => trail.push("req close"));
  next();
});
app.get("/orders/:ref", (req: Request, res: Response) => {
  trail.push(`handler: headersSent ${res.headersSent}`);
  res.json({ ref: req.params.ref });
  trail.push(`after res.json: headersSent ${res.headersSent}`);
});

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  const res = await fetch(`http://127.0.0.1:${port}/orders/PO-1`);
  console.log("client:", res.status, await res.text());
  for (let i = 0; i < 20 && !trail.includes("req close"); i++) {
    await new Promise((resolve) => setTimeout(resolve, 50)); // bounded: 1 s
  }
  for (const line of trail) console.log(line);
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
