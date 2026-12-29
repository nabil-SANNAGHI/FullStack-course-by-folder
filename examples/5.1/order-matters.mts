// file: examples/5.1/order-matters.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { NextFunction, Request, Response } from "express";

function gate(req: Request, res: Response, next: NextFunction): void {
  if (req.get("authorization") === undefined) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  next();
}

function makeApp(layersFirst: boolean) {
  const app = express();
  const layers = () => {
    app.use(express.json());
    app.use(gate);
  };
  if (layersFirst) layers();
  app.post("/orders", (req: Request, res: Response) => {
    res.json({ bodyType: typeof req.body });
  });
  app.get("/admin", (_req: Request, res: Response) => {
    res.json({ secret: "totals" });
  });
  if (!layersFirst) layers();
  return app;
}

for (const layersFirst of [false, true]) {
  const server = makeApp(layersFirst).listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;
  try {
    console.log(layersFirst ? "json and gate before the routes" : "json and gate last");
    const post = await fetch(`${base}/orders`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: "token" },
      body: JSON.stringify({ ref: "PO-1" }),
    });
    console.log("  POST /orders", post.status, await post.text());
    const admin = await fetch(`${base}/admin`);
    console.log("  GET /admin, no authorization", admin.status, await admin.text());
  } finally {
    server.closeAllConnections();
    server.close();
    await once(server, "close");
  }
}
