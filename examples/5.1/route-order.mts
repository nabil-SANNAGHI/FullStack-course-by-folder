// file: examples/5.1/route-order.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";

const byRef = (req: Request, res: Response) => {
  res.json({ handler: "byRef", ref: req.params["ref"] });
};
const exportAll = (_req: Request, res: Response) => {
  res.json({ handler: "exportAll" });
};

function makeApp(literalFirst: boolean) {
  const router = express.Router();
  if (literalFirst) router.get("/orders/export", exportAll);
  router.get("/orders/:ref", byRef);
  if (!literalFirst) router.get("/orders/export", exportAll);
  return express().use(router);
}

for (const literalFirst of [false, true]) {
  const server = makeApp(literalFirst).listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  try {
    console.log(literalFirst ? "literal route first" : ":ref route first");
    for (const path of ["/orders/PO-1", "/orders/export"]) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`);
      console.log(`  GET ${path} ->`, res.status, await res.text());
    }
  } finally {
    server.closeAllConnections();
    server.close();
    await once(server, "close");
  }
}
