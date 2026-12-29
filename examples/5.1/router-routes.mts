// file: examples/5.1/router-routes.mts
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import express from "express";
import type { Request, Response } from "express";

const showParams = (req: Request, res: Response) => {
  res.json({ params: req.params, base: req.baseUrl });
};
const merged = express.Router({ mergeParams: true });
merged.get("/lines/:n", showParams);
const plain = express.Router();
plain.get("/lines/:n", showParams);
const loader = express.Router();
loader.param("ref", (_req, res, next, value: string, name: string) => {
  res.locals["seen"] = `${name}=${value}`;
  next();
});
loader.get("/:ref", (req: Request, res: Response) => {
  res.json({ seen: res.locals["seen"], ref: req.params["ref"] });
});

const app = express();
app.use("/merged/:ref", merged);
app.use("/plain/:ref", plain);
app.use("/orders", loader);

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const { port } = server.address() as AddressInfo;
try {
  for (const path of ["/merged/PO-1/lines/2", "/plain/PO-1/lines/2", "/orders/PO-9"]) {
    const res = await fetch(`http://127.0.0.1:${port}${path}`);
    console.log(`GET ${path} ->`, res.status, await res.text());
  }
} finally {
  server.closeAllConnections();
  server.close();
  await once(server, "close");
}
