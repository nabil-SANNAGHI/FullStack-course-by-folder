// file: examples/5.1/clinic-debug.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";

const app = express();
app.get("/orders/:ref", (req: Request, res: Response) => {
  res.json({ ref: req.params["ref"] });
});
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  await fetch(`http://127.0.0.1:${port}/orders/PO-1`);
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
