// file: examples/5.2/prefix.mts
// One router under "/v1", with the app's matching options off and on. The first request
// is the contract; the others are near misses (the last one changes the case of a
// path inside the mount). Then two prefixes that mean "no prefix",
// and the label an access log could use: `baseUrl` plus `route.path`.
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Express, Request, Response } from "express";
import { createController } from "./compose/orders/controller.mts";
import { createOrdersRouter } from "./compose/orders/router.mts";
import { createService } from "./compose/orders/service.mts";
import { memoryRepository } from "./compose/repository.mts";

const repository = memoryRepository([{ ref: "A-1", qty: 1 }]);
const orders = createOrdersRouter(createController(createService(repository)));
const label = (req: Request, res: Response): void => {
  res.json({ label: `${req.baseUrl}${req.route.path}` });
};

async function ask(app: Express, paths: string[]): Promise<string[]> {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const { port } = server.address() as AddressInfo;
  const answers: string[] = [];
  for (const path of paths) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`);
    const body = path.endsWith("/orders") ? ` ${await res.text()}` : "";
    answers.push(`${res.status}${body}`);
  }
  server.close();
  await once(server, "close");
  return answers;
}

const paths = ["/v1/orders/A-1", "/orders/A-1", "/V1/orders/A-1", "/v1/orders/A-1/",
  "/v1/ORDERS/A-1"];
console.log(`columns: ${paths.join(" ")}`);
for (const enabled of [[], ["case sensitive routing"], ["case sensitive routing",
  "strict routing"]]) {
  const app = express();
  for (const name of enabled) app.enable(name);
  app.use("/v1", orders);
  const name = enabled.length === 0 ? "defaults" : enabled.join(" + ");
  console.log(`${name.padEnd(40)} ${(await ask(app, paths)).join(" ")}`);
}
for (const prefix of ["", "/", "/v1"]) {
  const app = express();
  const inner = express.Router();
  inner.get("/orders", label);
  app.use(prefix, inner);
  const url = `${prefix === "/v1" ? "/v1" : ""}/orders`;
  console.log(`prefix ${JSON.stringify(prefix)}:`, ...(await ask(app, [url])));
}
