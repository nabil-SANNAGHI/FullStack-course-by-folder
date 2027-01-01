// file: examples/5.1/strictness.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response, RouterOptions } from "express";

function makeApp(options: RouterOptions) {
  const router = express.Router(options);
  router.get("/orders/export", (_req: Request, res: Response) => {
    res.send("export");
  });
  router.get("/orders/:ref", (req: Request, res: Response) => {
    res.send(`order ${req.params["ref"]}`);
  });
  return express().use(router);
}

const variants: [string, RouterOptions][] = [
  ["default router", {}],
  ["strict + caseSensitive", { strict: true, caseSensitive: true }],
];
for (const [label, options] of variants) {
  const server = makeApp(options).listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  try {
    console.log(`${label}:`);
    for (const path of ["/orders/PO-1", "/ORDERS/PO-1", "/orders/PO-1/",
      "/orders/export/"]) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`);
      console.log(`  GET ${path} ->`, res.status);
    }
  } finally {
    server.closeAllConnections();
    server.close();
    await once(server, "close");
  }
}
