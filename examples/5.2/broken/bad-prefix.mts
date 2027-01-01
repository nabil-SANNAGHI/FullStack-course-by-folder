// file: examples/5.2/broken/bad-prefix.mts
// BROKEN: the prefix has no leading slash. Express raises no error; nothing matches.
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import { createController } from "../compose/orders/controller.mts";
import { createOrdersRouter } from "../compose/orders/router.mts";
import { createService } from "../compose/orders/service.mts";
import { memoryRepository } from "../compose/repository.mts";

const repository = memoryRepository([{ ref: "A-1", qty: 1 }]);
const router = createOrdersRouter(createController(createService(repository)));
const app = express();
app.use("v1", router);
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
try {
  const { port } = server.address() as AddressInfo;
  for (const path of ["/v1/orders/A-1", "/orders/A-1", "/V1/orders/A-1"]) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`);
    console.log(`GET ${path} ${res.status}`);
  }
} finally {
  server.close();
  await once(server, "close");
}
