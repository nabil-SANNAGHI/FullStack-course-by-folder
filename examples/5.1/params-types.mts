// file: examples/5.1/params-types.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";

const router = express.Router();
router.get("/orders/:ref", (req, res) => {
  const ref: string = req.params.ref; // typed from the path string
  res.json({ ref });
});
router.get("/files/*splat", (req, res) => {
  const parts: string[] = req.params.splat; // a splat parameter is an array
  res.json({ parts });
});
const app = express().use("/v1", router);

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  for (const url of ["/v1/orders/PO-1", "/v1/files/a/b"]) {
    const res = await fetch(`http://127.0.0.1:${port}${url}`);
    console.log(`GET ${url} ->`, res.status, await res.text());
  }
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
